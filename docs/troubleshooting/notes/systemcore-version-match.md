---
title: Systemcore image, WPILib and Driver Station versions must match
date: 2026-12-21
url: https://github.com/wpilibsuite/SystemcoreTesting
---

Systemcore image 2027.1.x works only with WPILib 2027.1 releases and the FIRST Driver Station. The NI Driver Station does not connect to a Systemcore on this image. The year and the first number after it must match on all three: image, WPILib and Driver Station. As of December 2026 the current releases are betas. Vendor libraries built for the WPILib alpha releases do not work with the 2027.1 beta.

Production Systemcore units, from the Kickoff Kit or bought from FIRST, use the Beta image. The Alpha image is only for the original alpha test hardware, which has no port labels. Update from the web dashboard at robot.local with the `.llupdate` file.
