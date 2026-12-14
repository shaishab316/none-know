/**
 * A very quiet backdrop: two soft glows that drift slowly behind the page.
 * Transform-only, so it stays smooth, and it holds still for anyone who
 * prefers reduced motion.
 */
export default function Backdrop() {
  return (
    <div aria-hidden="true" className="backdrop">
      <span className="blob blob-a" />
      <span className="blob blob-b" />
    </div>
  );
}
