import Image from "next/image";
import { useId, useState } from "react";
import { FileCheck2, Upload, X } from "lucide-react";
import { generateReactHelpers } from "@uploadthing/react";
import type { OurFileRouter } from "@/app/api/uploadthing/core";
import styles from "./BookForm.module.css";

const { useUploadThing } = generateReactHelpers<OurFileRouter>();

async function checkFile(file: File, epub: boolean) {
  const limit = epub ? 32 : 4;
  if (!file.size || file.size > limit * 1024 * 1024)
    throw new Error(`Choose a non-empty file up to ${limit} MB.`);
  if (epub) {
    // EPUB requires an uncompressed mimetype entry first in the ZIP.
    const header = new DataView(await file.slice(0, 128).arrayBuffer());
    const text = new TextDecoder().decode(header.buffer.slice(30, 58));
    if (
      !/\.epub$/i.test(file.name) ||
      header.byteLength < 58 ||
      header.getUint32(0, true) !== 0x04034b50 ||
      header.getUint16(8, true) !== 0 ||
      header.getUint16(26, true) !== 8 ||
      header.getUint16(28, true) !== 0 ||
      text !== "mimetypeapplication/epub+zip"
    )
      throw new Error("Choose an EPUB with a valid EPUB container.");
    return file.type === "application/epub+zip"
      ? file
      : new File([file], file.name, { type: "application/epub+zip" });
  }
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw new Error("Choose a JPEG, PNG or WebP image.");
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("This image could not be opened.");
  const { width, height } = bitmap;
  bitmap.close();
  if (width < 2 || height < 2 || width * height > 64000000)
    throw new Error(
      "Choose an image at least 2 pixels on each side and up to 64 megapixels.",
    );
  return file;
}

type Props = {
  label: string;
  image?: string;
  file?: boolean;
  disabled: boolean;
  busy: (value: boolean) => void;
  change: (value: string | null) => void;
};

export function EditorUpload({
  label,
  image,
  file,
  disabled,
  busy,
  change,
}: Props) {
  const id = useId();
  const epub = file !== undefined;
  const present = image || file;
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [filename, setFilename] = useState("");
  const { startUpload } = useUploadThing(
    epub ? "bookFileUploader" : "bookCoverUploader",
    {
      onUploadProgress: setProgress,
      onUploadError: (err) =>
        setError(err.message || "Upload failed. Try again."),
    },
  );

  async function upload(selected: File) {
    setError("");
    busy(true);
    setProgress(0);
    try {
      const result = await startUpload([await checkFile(selected, epub)]);
      if (!result) {
        setError((previous) => previous || "Upload failed. Try again.");
        return;
      }
      const url = result[0]?.serverData?.url;
      if (!url || !url.startsWith("https://"))
        throw new Error("Storage did not confirm this upload. Try again.");
      change(url);
      setFilename(selected.name);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Upload failed. Try again.",
      );
    } finally {
      setProgress(null);
      busy(false);
    }
  }

  return (
    <div className={styles.asset}>
      <div className={styles.row}>
        {image && (
          <Image
            src={image}
            alt={label}
            width={72}
            height={88}
            className={styles.thumbnail}
          />
        )}
        <div className={styles.assetName}>
          <strong>{label}</strong>
          <small>
            {epub ? "EPUB · up to 32 MB" : "JPEG, PNG or WebP · up to 4 MB"}
          </small>
          {epub && (
            <span role="status">
              {file ? (
                <>
                  <FileCheck2 size={15} />{" "}
                  {filename ? filename + " · Ready to save" : "File attached"}
                </>
              ) : (
                "No file attached"
              )}
            </span>
          )}
        </div>
      </div>
      <div className={styles.row}>
        <label className={styles.upload}>
          <Upload size={15} />
          {present ? "Replace" : "Upload"}
          <input
            type="file"
            disabled={disabled}
            aria-label={label}
            aria-describedby={id}
            accept={
              epub
                ? ".epub,application/epub+zip"
                : "image/png,image/jpeg,image/webp"
            }
            onChange={(event) => {
              const selected = event.target.files?.[0];
              event.target.value = "";
              if (selected) void upload(selected);
            }}
          />
        </label>
        {present && (
          <button
            type="button"
            className={styles.remove}
            disabled={disabled}
            aria-label={"Remove " + label}
            onClick={() => {
              change(null);
              setFilename("");
              setError("");
            }}
          >
            <X size={15} /> Remove
          </button>
        )}
        {progress !== null && (
          <span role="status">
            {progress === 100 ? "Verifying…" : `Uploading ${progress}%`}
          </span>
        )}
      </div>
      <div id={id}>
        {error && (
          <span role="alert" className={styles.error}>
            {error}
          </span>
        )}
      </div>
    </div>
  );
}
