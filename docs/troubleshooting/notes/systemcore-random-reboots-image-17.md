---
title: Systemcore locks up and reboots at random on images before 17
date: 2026-12-21
url: https://docs.limelightvision.io/reports/systemcore-beta-lockup
---

The Systemcore stops responding, then the hardware watchdog reboots it. The cause is a lockup triggered by Ethernet receive traffic together with CAN bus traffic. High CPU load makes it more frequent. Limelight mitigated it in Alpha and Beta image 17. Check the image version on the web dashboard at robot.local and update if it is older than 17. If the reboots continue on a newer image, check power and take a support bundle.
