# Unused: the photo that travels to section 2

The other version of the left half of `/information`'s second screen, kept in case it is wanted again:
the photo from section 1 slides there on scroll, and its mountains turn into a flat grey shadow. The
page shows the googly face (`../GooglyFace.tsx`) instead. Nothing imports this folder, so it is not
part of the site. The design is in `docs/superpowers/specs/2026-12-25-information-left-side-design.md`.

- `photoTravel.ts`, `travel.ts` (+ test): the movement and its maths
- `depthPhoto.ts`: `../depthPhoto.ts` plus the shadow
- `photo-travel.css`: its styles
- `FlowPage.patch`: how `../FlowPage.tsx` uses all of it

## Bring it back

1. From the project's root: `git apply components/info/unused-photo-travel/FlowPage.patch`
2. In `app/information/page.tsx`, remove `<GooglyFace />` and its import.
3. At the end of `app/globals.css`, paste the contents of `photo-travel.css`.

If `FlowPage.tsx` has changed a lot since, step 1 may be refused; make the patch's changes by hand then.
