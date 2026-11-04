import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {name:'Haristen Living',short_name:'Haristen Living',start_url:'/',display:'standalone',background_color:'#ffffff',theme_color:'#493323',icons:[{src:'/haristen-favicon.svg',sizes:'any',type:'image/svg+xml'}]};
}
