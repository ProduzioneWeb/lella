# Phone scroll integration
Source: user-supplied PhoneScrollHero in Pasted text.txt. Retains titleComponent, children, overlap, tilt and className, adding labelledBy. Integrated into the travel demo, leaving the main hero intact. Uses existing Italian copy and flight examples, with live React buttons instead of the sample fashion video.

## Motion and React review
| Before | After | Why |
| --- | --- | --- |
| Separate Motion transform properties | Single transform string | Animate composited properties only |
| Reduced-motion hook reads initial preference | Live owner-window media query | Detach scroll listener when preference changes |
| Focus flattened the phone | Focus freezes current pose | Prevent pointer target movement before click |
| Full motion component | LazyMotion DOM features | Reduce unused gesture/layout code |
| Generic Hero label | demo-heading linkage | Meaningful section navigation |

Passive scroll coalesces to one RAF. Resize recomputes progress. Cleanup removes subscriptions and pending frames. No React state updates per scroll tick. Static SSR pose matches hydration. Reduced motion removes travel and uses natural-height layout. No perpetual motion, autoplay or scroll interception.

## Visual review
Inspected 1440px and 360px screenshots; phone fits without horizontal overflow and retains the existing ribbon background. Miniature screen content stays within the device; external body type remains readable. First interaction check found focus movement interfering with clicks; fixed by freezing the pose. FAQ, waitlist, privacy, tracking and SEO unchanged. No deployment.

Final validation: production build and TypeScript lint passed. All 14 integration tests passed. Browser checks passed at1440/360: distinct initial/final transforms, no horizontal overflow, flight click opens the demo, focus freezes motion, live reduced-motion preference yields transform:none. Scoped axe found no WCAG A/AA violations; no page errors. Production screenshots reviewed. Initial build hit disk exhaustion; project-generated .next/cache was cleared and the retry passed. First-load JS175kB with the new motion dependency (previous132kB); LazyMotion avoids the full187kB version.
