---
title: roboRIO status lights: Power, Status LED flashing and Comm light off
date: 2026-12-21
url: https://docs.wpilib.org/en/stable/docs/hardware/hardware-basics/status-lights-ref.html
---

The roboRIO has Power, Status, Comm and Mode lights. Only a roboRIO has a Comm light.

- Power green: good. Amber: brownout protection, outputs disabled. Red: short on a user power rail.
- Status off: normal. It is on only while booting.
- Status 2 flashes then a pause: software error, reimage. 3 flashes: safe mode, press reset. 4 flashes: software crashed twice, reboot, then reimage if it repeats.
- Status flashing without a pause, or solid after boot: unrecoverable error. On a roboRIO 2, power off, reseat the microSD card, check the slot for debris, then reimage the card. On a roboRIO 1, press reset once, then hold reset for 5 seconds for safe mode and reimage over USB.
- Comm off: no Driver Station communication. Solid red: Driver Station connected but no robot code. Blinking red: E-stopped. Solid green: good.
