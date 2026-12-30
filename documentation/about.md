# About Page Summary

## Key Points

- The About page is the application's public unauthenticated page.
- It is rendered by `frontend/src/components/AboutView.jsx`.
- Its route is `/about`; the authenticated Ma collection page is `/collection`.
- It must not call a protected backend endpoint without a token.
- It uses the static image `/about-home-image.jpg`.

## Objective

The About page presents CloudCollectionApp's features without going into
technical details. It must explain the value of the application to an
unauthenticated visitor while keeping access to sign-in and the main menu
available.

## Functional Constraints

- The page must remain accessible without authentication.
- It must not expose collection data from a backend call.
- The content must remain descriptive and non-technical.
- The text must describe use cases: importing a collection, exploring owned
  games, viewing the authenticated home page, and maintaining account data.
- The feature presentation must explain that uploaded platform and game images
  are re-encoded before storage to remove private metadata such as GPS location,
  capture date, device information, EXIF, IPTC, XMP and embedded comments.
- It must also state that proposed images remain subject to administrator
  validation.
- The page must expose a single in-progress application notice with a link to
  `/feedback`; it must not embed the feedback form directly.
- The dedicated `/feedback` page may expose a feedback form only to
  authenticated non-GUEST application users. The form must call the protected
  backend endpoint so users can send feedback without a GitHub account, while
  unauthenticated visitors are invited to sign in first.
- Navigation must go through `MainMenu`.
- Actions reserved for an authenticated session must remain disabled through the
  menu when the user is not signed in.

## Image

- The displayed image is `frontend/public/about-home-image.jpg`.
- Do not replace this image with an external URL.
- If this public asset changes, verify the responsive rendering.
- The image must keep clear alternative text.

## UI and Responsiveness

- The component must remain separate from `HomeView`.
- Specific styles use the classes `aboutShell`, `aboutHeader`,
  `aboutContent`, `aboutHomeImage`, `aboutIntro` and `aboutFeatureGrid`.
- The feature grid must remain readable on desktop and collapse cleanly on
  mobile.
- Avoid technical details, long lists, and overly dense text.
- Do not turn this page into a complex marketing landing page.

## Development Rules

- Also read `documentation/menu.md` before changing the page menu.
- Also read `documentation/authentication.md` before any route or page access
  change.
- After a visual or JSX change, run at least `npm run build`.
- If the public asset changes, rebuild the frontend Docker image when Docker is
  available.
