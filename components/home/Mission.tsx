export function Mission() {
  return (
    <aside className="mission-note" aria-labelledby="mission-label">
      <div className="postcard">
        <div className="postage" aria-hidden="true">
          <i></i>
          <svg
            viewBox="0 0 120 60"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <circle cx="86" cy="30" r="26" />
            <circle cx="86" cy="30" r="21" />
            <path d="M0 14q10 -6 20 0t20 0t20 0t20 0M0 22q10 -6 20 0t20 0t20 0t20 0M0 30q10 -6 20 0t20 0t20 0t20 0M0 38q10 -6 20 0t20 0t20 0t20 0" />
          </svg>
        </div>
        <h3 id="mission-label">Our Mission</h3>
        <blockquote cite="https://www.biblegateway.com/passage/?search=1+Corinthians+15%3A58&amp;version=KJV">
          “Therefore, my beloved brethren, be ye stedfast, unmoveable, always
          abounding in the work of the Lord, forasmuch as ye know that your
          labour is not in vain in the Lord.”
        </blockquote>
        <cite>1 Corinthians 15:58 (KJV)</cite>
        <p>
          “We believe that ANY work you do for Jesus; No matter how big or how
          small, It will never be in vain. So keep going. Don’t give up. Your
          reward is in heaven.”
        </p>
      </div>
    </aside>
  );
}
