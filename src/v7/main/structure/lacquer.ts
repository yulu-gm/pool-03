// Wax and failed varnish at the actual returns, writing shelves and
// cashier queue. Distances are metres in the office frame. Reuse the
// grain and derivatives of the installed timber, including at low detail.
export const hallLacquer=/* glsl */`
    if(office>.5&&m==WOOD_ID&&p.x>-5.501&&p.x<20.501&&p.z>-.093&&p.z<2.494){
      bool south=p.z>2.27;
      bool writing=!south&&p.z>.087&&p.z<.261&&abs(p.y-1.306)<.022;
      bool cap=south&&p.z>2.305&&abs(p.y-1.131)<.0191;
      if(cap||writing||abs(p.y-.881)<.0232){
        float reach=south?min(abs(p.x-8.973333),abs(p.x-11.83333)):
          min(min(abs(p.x-4.64),abs(p.x-7.5)),min(abs(p.x-11.83333),abs(p.x-16.16667)));
        float queue=min(abs(p.x+2.68),abs(p.x-1.414));
        float windowUse=1.-smoothstep(.069,.561,queue+.061*wide);
        float turn=1.-smoothstep(.074,.528,reach+.083*scar+.057*wide);
        float touch=writing?windowUse:max(turn,windowUse*.61);
        float dist=cap?max(p.z-2.3085,1.15-p.y):
          writing?max(.2595-p.z,1.3205-p.y):max(.904-p.y,.121-(south?2.4-p.z:p.z));
        float palm=1.-smoothstep(.005,cap?.084:writing?.093:.022,dist+.007*wide);
        float worn=sat((touch*.92+.13)*palm*(.91+.31*fibreline+.21*scar));
        float edge=1.-smoothstep(.001,.009,dist);
        float chip=edge*touch*smoothstep(.07,.28,.54*scar+.29*wide+.39*fibreline);
        color*=1.-worn*vec3(.24,.328,.413);
        color=mix(color,vec3(.371,.208,.104),chip*.72);
        rough=mix(rough,.185+.061*scar,worn)+chip*.154;
        gloss*=1.+1.51*worn;
        microBump*=1.-.68*worn;
      }
    }
`
