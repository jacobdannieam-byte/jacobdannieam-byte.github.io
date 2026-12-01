---
# Feel free to add content and custom Front Matter to this file.
# To modify the layout, see https://jekyllrb.com/docs/themes/#overriding-theme-defaults

layout: page
title: Dannie Jacob
---

{% capture left_column %}
Howdy!

I'm an **Aerospace Engineering** student at **Texas A&M University** (National Merit Scholar, based in Houston / College Station) with a hands-on focus across flight systems, simulation, and software engineering.

On the **TAMU Sounding Rocketry Team (IREC)**, I design high-power rocket recovery bays, redundant dual-deploy avionics integrations, and separation mechanisms for 30,000-ft recovery missions.

In autonomous flight and systems engineering, I've built physics-accurate quadcopter digital twins in **NVIDIA Isaac Sim**, **Pegasus Simulator**, and **ROS 2** on HPRC GPU clusters (**SICK $10K Challenge Top 10**), written a bare-metal ARM bootloader in assembly and C, and trained in manual and CNC machining.

Outside the lab, I serve as Trip Staff with **TAMU Outdoor Adventures**, leading students and faculty on backcountry clinics and multi-day expeditions.
{% endcapture %}

{% capture right_column %}
![Dannie Jacob]({{ site.baseurl }}/assets/images/profile-card.svg){: style="width: 85%; max-width: 320px; height: auto; margin-top: 25px;"}
{% endcapture %}

{% include two-column.html col1=left_column col2=right_column %}
