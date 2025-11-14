# **App Name**: Verdant Virtuals

## Core Features:

- 3D Scene Initialization: Initialize a Three.js scene with a pot, plant, camera, and lighting, rendered to a full-screen canvas.
- Dynamic Plant Scaling: Scale the plant mesh dynamically based on growthProgress and growthStage variables to visually represent growth.
- Environmental Control Sliders: Implement sliders for lightIntensity and airQuality to control environmental conditions.
- Advanced Growth Simulation: Calculate plant growth and health impacts using waterLevel, lightIntensity, and airQuality variables, influencing growthProgress and overall plant health.
- Real-time State Display: Display real-time values for health, waterLevel, lightIntensity, and airQuality using progress bars and text.
- Camera Rotation: Implement mouse drag controls to allow users to rotate the camera around the plant, enabling different viewing angles.
- Time Advancement Controls: Provide '1 Hour', '6 Hours', and '1 Day' buttons to simulate the passage of time, triggering updates to plant state.

## Style Guidelines:

- Primary color: Deep green (#386641) to evoke a sense of nature and growth.
- Background color: Off-white (#F0F3F5) to provide a clean, neutral backdrop.
- Accent color: Light brown (#A68A64) for the plant pot and soil, providing an earthy contrast.
- Body and headline font: 'Alegreya', a serif font lending an elegant and intellectual feel.
- Use simple, outlined icons to represent environmental controls (light, water, air).
- Responsive layout with the 3D canvas dominating the screen and the control panel overlaid or adjacent, using Tailwind CSS for styling.
- Subtle, smooth transitions for plant growth and state updates to provide visual feedback to the user.