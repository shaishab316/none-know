/**
 * A soft, slowly drifting gradient behind every page, in the logo's cyan,
 * blue and indigo. Pure CSS (transform only, so it stays on the GPU) and it
 * holds still for anyone who prefers reduced motion.
 */
export default function Backdrop() {
  return (
    <div aria-hidden="true" className="backdrop">
      <span className="blob blob-a" />
      <span className="blob blob-b" />
      <span className="blob blob-c" />
    </div>
  );
}
