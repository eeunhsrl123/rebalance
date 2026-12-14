export const range = (key,label,min,max,step,unit='') => ({key,label,type:'range',min,max,step,unit});
export const select = (key,label,values) => ({key,label,type:'select',options:Object.entries(values).map(([value,label]) => ({value,label}))});
export const axes = {h:'수평',v:'수직'};
export function instance(width, height, params, handlers) {
  const view = {width,height};
  return {
    params, view, hasScore:false,
    setControl(key,value) { if (Object.hasOwn(params,key)) params[key] = value; },
    resize(w,h) { view.width=w; view.height=h; },
    ...handlers(view,params)
  };
}
