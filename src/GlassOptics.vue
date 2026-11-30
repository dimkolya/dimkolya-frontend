<template>
  <svg class="glass-filters" width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      <!-- Sample the backdrop at slightly different positions for each wavelength.
           Fill the exposed strip with the original sample to keep flat colors flat. -->
      <filter id="glass-dispersion" x="-5%" y="-10%" width="110%" height="120%" color-interpolation-filters="sRGB">
        <feOffset in="SourceGraphic" dx="2" dy="0.75" result="shiftRed" />
        <feComposite in="shiftRed" in2="SourceGraphic" operator="over" result="redSample" />
        <feColorMatrix in="redSample" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red" />
        <feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="green" />
        <feOffset in="SourceGraphic" dx="-2" dy="-0.75" result="shiftBlue" />
        <feComposite in="shiftBlue" in2="SourceGraphic" operator="over" result="blueSample" />
        <feColorMatrix in="blueSample" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="blue" />
        <feBlend in="red" in2="green" mode="screen" result="redGreen" />
        <feBlend in="redGreen" in2="blue" mode="screen" />
      </filter>
    </defs>
  </svg>
</template>
