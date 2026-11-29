# Accessibility

The target is WCAG 2.1 AA. This is a description of what was built and checked, not a
conformance claim.

## Supported

- Written content is static HTML. The 3D sky is decorative and hidden from assistive
  technology.
- Skip link, landmarks and ordered headings.
- Keyboard operation for navigation, command palette, display settings, observatory mode
  and the instruments, with a visible focus indicator.
- The command palette and display settings use native modal dialogs. Observatory mode makes
  the page behind it inert and returns focus when closed.
- Image plates accept arrow keys to move the cursor, with readouts announced politely.
- Flat views for 3D instruments.
- Reduced motion follows the operating system, with an override in **Display**.
- Latent-space classes differ by marker shape as well as colour.
- A print layout for the CV.

## Checked in automated browser runs (Chromium)

Text contrast, accessible names, target sizes, visibility of focus on every tab stop,
heading order, horizontal overflow from 320 px to desktop, reduced motion and the page
without JavaScript. The runs used a stand-in build; see [TESTING.md](TESTING.md).

## Not tested

- Screen readers (NVDA, JAWS, VoiceOver, TalkBack)
- Firefox and Safari
- Real touch devices
- 200% and 400% browser zoom on the real build
- An automated rule engine such as axe or Lighthouse

The image plates use `role="application"` so arrow keys reach them. Check how this reads in
the screen readers your visitors are likely to use.
