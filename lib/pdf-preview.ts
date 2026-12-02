import {getDocument,GlobalWorkerOptions,AnnotationMode} from 'pdfjs-dist';
// The worker is bundled locally; private documents never leave the browser/app.
GlobalWorkerOptions.workerSrc=new URL('pdfjs-dist/build/pdf.worker.min.mjs',import.meta.url).toString();
export function renderPdfCover(canvas:HTMLCanvasElement,url:string){
 const task=getDocument({url,withCredentials:true,disableAutoFetch:true,disableStream:true,disableRange:true,disableWorkerRendering:true});
 task.onPassword=()=>{void task.destroy();};
 const ready=(async()=>{
  const document=await task.promise,page=await document.getPage(1),base=page.getViewport({scale:1});
  const viewport=page.getViewport({scale:Math.min(560/base.width,880/base.height)});
  canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
  await page.render({canvas,viewport,annotationMode:AnnotationMode.DISABLE}).promise;
 })();
 return {ready,destroy:()=>{void task.destroy();}};
}
