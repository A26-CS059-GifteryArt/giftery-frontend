Local browser dependencies for the Fidget Clicker editor only.

- manifold.js / manifold.wasm: manifold-3d 3.5.3 (Apache-2.0).
- imagetracer.js: imagetracerjs 1.2.6 (Unlicense).
- zip.js: fflate 0.8.3 (MIT).
- fonts/: bundled DejaVu and Ubuntu fonts, with their redistribution licenses.

These files are copied unchanged from installed npm packages. Keeping the official
ES module outside Next's client bundler avoids evaluating its Node-only branch.
The module worker is same-origin and never transmits artwork to a server.
When upgrading dependencies, refresh the corresponding files and license notices.

geometry.mjs, worker.mjs, and export.mjs are application code. Geometry uses
millimeters with Z up. Colors are separate, non-overlapping relief volumes;
STL export unions those volumes into one cap. A 3MF export retains colored parts.
The cleaned top plate footprint is the master profile and retains the requested
longest-side dimension. A 0.25 mm-per-side offset forms its recessed well, and a
second offset of at least 5.0 mm forms the surrounding bezel. Requests below
5.0 mm are clamped, so the lower shell grows instead of shrinking the top plate.
The cap sits 0.78 mm inside that bezel and uses a 1.2 × 4.2 mm contour skirt for
guidance. The lower shell is hollow behind a 1.8 mm wall and retains a continuous
1.8 mm floor.

The centered MX plate opening is nominally 14.0 × 14.0 mm and opens into a
filleted blind pocket without passing through the base. A compact station and
low ribs connect it to the floor. The cap underside remains a continuous solid
plate; only its compact centered stem boss projects toward the switch. The female stem socket starts from nominal
4.10 × 1.17 mm cross arms plus 0.08 mm clearance per side. The vertical stack
is checked at rest and after 4 mm of cap travel. All fit dimensions are adjustable
in the generator and still require physical print and switch-fit testing.

The switch station is protected by a 3.0 mm structural margin and a minimum
26 mm safe plate footprint. The optional keychain tab also retains 5 mm of
material around its hole and uses a 10 mm-wide attachment neck.

Run geometry/export regressions with `node --test tests/fidget-geometry.test.mjs`.

## Final mesh quality

`mesh-quality.mjs` is shared by generation and export. Each kernel solid is
checked and simplified with a 0.00001 mm geometric error bound, then serialized,
exact-position welded, stripped of redundant/zero-area triangles, and validated.
Validation checks finite coordinates, index ranges, unique faces/vertices,
closed consistently wound edges, connected vertex fans, positive component
volumes, and color-part volume agreement with the unioned printable solid.
Both worker preview delivery and STL/3MF export reject validation failures.
Disjoint artwork islands are allowed; inverted/internal closed shells are not.

This pipeline operates on Manifold CSG solids, not arbitrary imported meshes.
It relies on the geometry kernel for Boolean intersection correctness; topology
and volume checks are not a general exhaustive triangle self-intersection proof.
Physical switch-fit, material tolerances, orientation and supports still require
slicer/print validation.

Three.js applies 30-degree creased normals only to a rendering copy of the final
mesh. Normal surfaces are opaque and do not draw edges. Hover/selection uses
35-degree feature edges; the physical switch housing alone is translucent.
STL/3MF never contain viewer shading, highlight, grid or switch-reference meshes.

## Puzzle keyboard caps

Individual puzzle caps use `cap-profile.mjs`: a broad lower skirt, gently inset
upper walls, rounded shoulders and a flat, flush-inlaid top. The shared defaults
are `topHeight: 4`, `sideTaper: 0.85`, `topEdgeRadius: 0.7`, and
`bottomEdgeRadius: 0.25` (mm). `topHeight` controls the roof datum extension;
the full hollow body is 7 mm tall at defaults. Callers can override the profile
through `settings.capProfile`; each module receives the same parameters.

The underside has nominal 1.2 mm walls, a 2 mm roof and an internal female MX
socket. Its entrance stays at the existing switch engagement height. Compact
footprints expand when necessary to fit the skirt around the reference switch.
The lower switch station is narrowed to leave clearance around the moving skirt;
its closed floor and retention opening remain intact. Fidget geometry is unchanged.

Tests check the complete cap against the shell and the skirt against the reference
switch body/flange at 0.5 mm intervals over 4 mm travel. This does not model the
switch's internal moving actuator or replace a physical socket-fit test.
