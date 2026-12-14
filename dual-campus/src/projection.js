import {rings} from './survey.js';
// 生活区、西区、东区各自的道路角度不同。先在各区内部去斜，再拼接两段校门路。
const axes=[[3200,5430,-8.25,2275,1950],[6020,4825,20.62,4528,1800],[11200,2200,10,8660,1430]];
export function project([x,y]){
 const [cx,cy,degrees,dx,dy]=axes[x<3050?0:x<8880?1:2],angle=degrees*Math.PI/180;
 const co=Math.cos(angle)*.72,sn=Math.sin(angle)*.72;
 return [Math.round(co*(x-cx)-sn*(y-cy)+dx),Math.round(sn*(x-cx)+co*(y-cy)+dy)]
}
export function rect(id,ring){
 const pts=(ring==null?rings[id].flat():rings[id][ring]).map(project),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
 const x=Math.min(...xs),y=Math.min(...ys);
 return [x,y,Math.max(...xs)-x,Math.max(...ys)-y]
}
