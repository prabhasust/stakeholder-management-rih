// The style guide page as a lazy chunk (F-050 FR-045, T-07): the page's code is asked for when it is first drawn, and the shell
// draws it only after `styleGuideRouteOf` said yes. A build in live, missing or unrecognised mode never asks for it. It sits in
// its own file, apart from `style-guide-route.ts`, because that file is plain TypeScript read by the route tests and the
// unit type check, which want a file extension on a dynamic import that the web app's bundler does not.
import { lazy } from "react";

export const LazyStyleGuidePage = lazy(() => import("./StyleGuidePage"));
