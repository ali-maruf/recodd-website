/**
 * The logo, traced from the brand mark on its pixel grid: "REC" in
 * blocky letters, outlined "ODD" stacked at upper right, a solid bar
 * underneath and "STUDIOS" below. One colour, so it inherits
 * currentColor and scales with type via `size` (rem).
 */
export default function Wordmark({
  size = 1,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={`inline-block select-none ${className}`}
      style={{ fontSize: `${size}rem`, height: "2.2em", width: "auto" }}
      viewBox="0 0 334 72"
      fill="currentColor"
      shapeRendering="crispEdges"
      role="img"
      aria-label="REC ODD STUDIOS"
    >
      <path d="M220 0h24v6h-24zM256 0h30v6h-30zM298 0h30v6h-30zM71 0h73v8h-73zM0 0h68v12h-68zM147 0h48v12h-48zM76 8h68v4h-68zM147 12h12v2h-12zM182 12h25v2h-25zM214 6h12v23h-12zM238 6h12v23h-12zM256 6h12v23h-12zM280 6h12v23h-12zM298 6h12v23h-12zM321 6h13v23h-13zM48 12h24v18h-24zM76 12h20v18h-20zM183 14h24v16h-24zM214 29h36v1h-36zM256 29h36v1h-36zM298 29h36v1h-36zM76 30h56v3h-56zM0 12h24v23h-24zM48 30h12v5h-12zM220 30h24v6h-24zM256 30h30v6h-30zM298 30h30v6h-30zM63 33h69v9h-69zM63 42h68v1h-68zM183 42h24v1h-24zM211 42h123v1h-123zM0 35h60v13h-60zM210 43h124v11h-124zM211 54h123v1h-123zM135 14h24v43h-24zM63 43h33v14h-33zM182 43h25v16h-25zM36 48h24v11h-24zM76 57h20v2h-20zM147 57h12v2h-12zM213 58h2v1h-2zM230 58h6v1h-6zM269 58h2v1h-2zM329 58h2v1h-2zM36 59h36v1h-36zM76 59h67v1h-67zM147 59h60v1h-60zM212 59h5v1h-5zM269 59h5v1h-5zM306 59h6v1h-6zM327 59h5v1h-5zM229 59h7v2h-7zM211 60h6v1h-6zM305 60h8v1h-8zM327 60h6v1h-6zM269 60h7v2h-7zM211 61h3v1h-3zM215 61h2v1h-2zM304 61h5v1h-5zM310 61h4v1h-4zM326 61h7v1h-7zM211 62h4v1h-4zM273 62h4v1h-4zM311 62h4v1h-4zM327 62h3v1h-3zM211 63h6v1h-6zM327 63h5v1h-5zM212 64h6v1h-6zM328 64h5v1h-5zM248 59h3v7h-3zM254 59h3v7h-3zM269 62h3v4h-3zM304 62h3v4h-3zM274 63h3v3h-3zM312 63h3v3h-3zM330 65h4v1h-4zM215 65h3v2h-3zM210 66h3v1h-3zM248 66h4v1h-4zM253 66h4v1h-4zM304 66h4v1h-4zM310 66h4v1h-4zM326 66h3v1h-3zM331 66h3v1h-3zM269 66h7v2h-7zM211 67h7v1h-7zM249 67h7v1h-7zM305 67h9v1h-9zM326 67h7v1h-7zM289 59h3v10h-3zM231 61h3v8h-3zM211 68h6v1h-6zM250 68h5v1h-5zM269 68h6v1h-6zM306 68h7v1h-7zM327 68h6v1h-6zM213 69h3v1h-3zM232 69h2v1h-2zM251 69h2v1h-2zM269 69h4v1h-4zM289 69h2v1h-2zM308 69h2v1h-2zM328 69h3v1h-3zM0 48h24v23h-24zM76 60h68v11h-68zM147 60h48v11h-48zM48 60h24v12h-24zM1 71h23v1h-23zM76 71h67v1h-67zM147 71h47v1h-47z" />
    </svg>
  );
}
