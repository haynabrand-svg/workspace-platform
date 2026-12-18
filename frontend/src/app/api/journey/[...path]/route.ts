import { backendFetch } from "@/lib/backend";
type Context = { params: Promise<{ path: string[] }> };
async function forward(request:Request,context:Context,method:string){
 try{
  const {path}=await context.params;
  const incoming=new URL(request.url);
  const suffix=incoming.search;
  const body=["GET","HEAD"].includes(method)?undefined:await request.text();
  const response=await backendFetch("/api/v1/journey/"+path.join("/")+"/"+suffix,{method,headers:body?{"content-type":request.headers.get("content-type")||"application/json"}:undefined,body});
  return new Response(await response.text(),{status:response.status,headers:{"content-type":response.headers.get("content-type")||"application/json"}});
 }catch{return Response.json({detail:"The Student Journey service is currently unavailable."},{status:503});}
}
export async function GET(r:Request,c:Context){return forward(r,c,"GET");}
export async function POST(r:Request,c:Context){return forward(r,c,"POST");}
export async function PATCH(r:Request,c:Context){return forward(r,c,"PATCH");}
export async function PUT(r:Request,c:Context){return forward(r,c,"PUT");}
export async function DELETE(r:Request,c:Context){return forward(r,c,"DELETE");}
