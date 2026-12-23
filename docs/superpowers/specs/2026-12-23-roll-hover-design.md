# Dice-roll hover — short design (2026-12-23)

## Intent
Hovering a header or view-switch control rolls it like a die, one face only: the plain label tips up
and away and a solid face in the opposite theme comes up from below. Leaving rolls it back.

## Approaches
- **Separate face layer (chosen).** The label rolls in place; the face rolls in on a layer above the
  header. Costs a small component that lines the face up with the control.
- CSS only, inside each control: the header blends with `difference`, so over a photo the face would
  be a photo negative. Rejected.
- Dropping the blend on hover: the other white labels vanish on a light page. Rejected.

## Decided (by the owner)
- Controls: Selected works, Information, Contact, Dark/Light, Explore, Grid, List.
- One quarter turn upwards, about 0.45 s, soft ease; reverses when the cursor leaves.
- Inverts both ways: dark face on the light site, light face on the dark site. Solid over photos.
- Box on hover only; no border, 4 px corner radius, about 8 px either side of the word.
- No hover underline on these controls. The active view does not stay rolled.

## Builder's calls
- The shared header rolls on every page, "Back" included. "Selected works" rolls but is not a link.
- The face mirrors the label's text and Redaction cut, so click effects and "Copied" show on it.
- The crosshair takes the page colour while a control is rolled, so it shows on the face.
- Fine-pointer desktop only. Reduced motion: the face fades in without turning.

## Steps
1. Mark the controls (`data-roll`, `.roll-label`) → typecheck, lint.
2. `components/motion/RollFaces.tsx` and its styles → existing tests and build pass.
3. Browser: both themes, over photos, fast moves between controls, clicks, page changes.
