import { z } from "zod";
import sharp from "sharp";
import { MAX_HERO_BOOKS } from "./hero";
import {
  checkCategory,
  Conflict,
  transaction,
  writeAdmin,
} from "./admin-write";
import { place } from "./lineup";
import { uploadThingKey } from "./uploads";
import { normalizeBookLinks } from "./printlink";
import { ebookAttachment } from "./ebooks";
import { slugify } from "./utils";
import { randomUUID } from "node:crypto";

const optional = z.string().trim().max(2048).nullish();
const input = z.object({
  title: z.string().trim().min(1).max(400),
  author: z.string().trim().max(250),
  description: z.string().trim().max(50000),
  category: z.string().trim().max(100),
  subtitle: optional,
  language: optional,
  isbn: optional,
  publishedAt: z.coerce.date().optional(),
  coverImage: z.string().max(2048).nullish(),
  releaseBackground: optional,
  extraImages: z.array(z.string().max(2048)).max(20).optional(),
  digitalFileUrl: optional,
  mixamPrintLink: optional,
  mixamHardbackLink: optional,
  amazonLink: optional,
  appleBooksLink: optional,
  googleBooksLink: optional,
  visibility: z.enum(["published", "draft", "archived"]),
  isNewRelease: z.boolean(),
  isFeatured: z.boolean(),
  heroPosition: z
    .number()
    .int()
    .min(1)
    .max(MAX_HERO_BOOKS)
    .nullable()
    .optional(),
  lineup: z.array(z.string()).optional(),
  updatedAt: z.coerce.date().optional(),
});
async function image(url: string) {
  if (!uploadThingKey(url) || !url.startsWith("https://"))
    throw new Conflict("Upload an image through the editor.");
  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
  });
  if (!response.ok || !response.body)
    throw new Conflict("Image storage could not be verified.");
  const reader = response.body.getReader(),
    chunks: Uint8Array[] = [];
  let bytes = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 4194304) {
      await reader.cancel();
      throw new Conflict("Images must be 4 MB or smaller.");
    }
    chunks.push(value);
  }
  const meta = await sharp(Buffer.concat(chunks), {
    limitInputPixels: 64000000,
  })
    .metadata()
    .catch(() => null);
  if (
    !meta ||
    !["jpeg", "png", "webp", "avif", "heif", "gif"].includes(meta.format) ||
    meta.width < 2 ||
    meta.height < 2
  )
    throw new Conflict("Use a supported image with valid dimensions.");
}
export function saveBook(req: Request, id?: string) {
  return writeAdmin(req, async (raw) => {
    const { prisma } = await import("./prisma");
    const original = id
      ? await prisma.book.findUnique({ where: { id } })
      : null;
    const {
      heroPosition,
      lineup: expected,
      updatedAt,
      coverImage,
      digitalFileUrl,
      ...data
    } = input.parse(
      original
        ? {
            title: original.title,
            author: original.author,
            category: original.category,
            description: original.description,
            isNewRelease: original.isNewRelease,
            isFeatured: original.isFeatured,
            ...raw,
          }
        : raw,
    );
    const linkError = normalizeBookLinks(data);
    if (linkError) throw new Conflict(linkError);
    if (data.visibility === "published" && (!data.description || !data.author))
      throw new Conflict("Enter an author and description before publishing.");
    if (
      id &&
      (!original ||
        original.visibility === "deleted" ||
        !updatedAt ||
        +original.updatedAt !== +updatedAt)
    )
      throw new Conflict("This title changed. Reload it before saving.");
    const previous = [
      original?.coverImage,
      original?.releaseBackground,
      ...(original?.extraImages ?? []),
    ];
    for (const src of new Set([
      coverImage,
      data.releaseBackground,
      ...(data.extraImages ?? []),
    ])) {
      if (src && !previous.includes(src)) await image(src);
    }
    if (
      digitalFileUrl &&
      digitalFileUrl !== original?.digitalFileUrl &&
      !(await ebookAttachment({ digitalFileUrl, title: data.title }, true))
    )
      throw new Conflict("Upload a valid EPUB before saving.");
    return transaction(async (tx) => {
      await checkCategory(tx, data.category);
      const patch = {
        ...data,
        ...(coverImage !== undefined ? { coverImage: coverImage ?? "" } : {}),
        ...(digitalFileUrl !== undefined &&
        digitalFileUrl !== original?.digitalFileUrl
          ? {
              digitalFileUrl: digitalFileUrl || null,
              hasDigital: !!digitalFileUrl,
            }
          : {}),
      };
      let slug = original?.slug || slugify(data.title) || randomUUID();
      if (!id && (await tx.book.findUnique({ where: { slug } })))
        slug += "-" + randomUUID();
      const book = original
        ? await tx.book.update({
            where: { id: original.id, updatedAt: original.updatedAt },
            data: patch,
          })
        : await tx.book.create({
            data: {
              ...patch,
              slug,
              coverImage: coverImage ?? "",
              price: 0,
              stock: 0,
              hasPhysical: false,
              hasDigital: !!digitalFileUrl,
            },
          });
      const position =
        book.visibility === "published" && book.publishedAt <= new Date()
          ? heroPosition === undefined
            ? book.heroPosition
            : heroPosition
          : null;
      if (position !== book.heroPosition) {
        if (!expected)
          throw new Conflict("Reload the Hero lineup before saving.");
        await place(tx, book.id, position, expected);
      }
      return tx.book.findUniqueOrThrow({
        where: { id: book.id },
        omit: { digitalFileUrl: true },
      });
    });
  });
}
