import {sunDir} from '../pools/data'
// One 4 ft glass roll spans 96 openings of the 1/2 inch welded grid.
// Use this as the scale of surface variation and limit the shader to
// the marked, vertical panes cut from this stock.
export const wirePitch=.0127,wireScale=96*wirePitch
// This aperture is the UV-cut, wire-backed pane in the stair module.
// Printed hotel windows are boxes with a bevel. The pool and tower roofs
// are unmarked. Their existing day and night sky branches stay separate.
export const stairOptics=/* glsl */`
      if(!roof&&kind.w>.5&&trim.w==0.&&abs(trim.z-${wireScale.toFixed(4)})<.0007){
        // The cut occupies just a piece of the wire sheet. Its real
        // gasket distances were measured on that pane in metres.
        gasket=0.;
        // The service well and east-facing hotel return see only diffuse
        // sky. The exposed openings share the two local solar directions
        // of the area-light transport (flights are in L0 coordinates).
        bool poolSide=n.z<-.9||n.x>.9;
        bool tower=n.z>.9&&p.z< -2.;
        sunward=poolSide?vec3(-${sunDir[0]},${sunDir[1]},${sunDir[2].toFixed(4)}):tower?vec3(-.248,.344,-1.):n;
        // Diffuse transmission through the textured plate broadens the
        // horizon. The lowest rays pick up a warmer, dimmer ground return.
        float horizon=smoothstep(-.42,.24,-V.y+.044*haze);
        up=.08+.86*smoothstep(-.28,.67,-V.y);
        pane=-.86*(1.-horizon);
        fogging*=1.34;
      }
`
