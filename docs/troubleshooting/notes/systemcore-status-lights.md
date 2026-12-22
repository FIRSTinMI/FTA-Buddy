---
title: Systemcore status lights: Power, Mode and Status LED blinking red
date: 2026-12-21
url: https://frcdocs.readthedocs.io/en/latest/docs/hardware/hardware-basics/status-lights-ref.html
---

A Systemcore has three lights and a small screen. It has no Comm light.

- Power solid green: input power is good. Power off: no power, or the leads are reversed.
- Mode solid yellow: robot on and disabled. Mode blinking yellow: robot enabled.
- Status off: no faults.
- Status solid red: a hardware fault that has not cleared, such as overcurrent on a port. The screen names it.
- Status slow red blink: the screen itself has a fault.
- Status fast red blink: a CAN bus is unavailable or down, or the controller is in brownout. The screen shows a box per CAN bus: a single flashing pixel means unavailable, an empty box means down, a blinking box means healthy. Default brownout is 6.75 V, recovery 7.5 V.
