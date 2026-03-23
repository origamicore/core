import RouteResponse from "../models/routeResponse";

export default class RouteExecutor
{
    async execute(parent:any,functionName:string,args:any[]):Promise<RouteResponse>
    {
        let data=args.slice();
        data.push(parent);
        try{
            let res=await parent[functionName](...data);
            if(res instanceof RouteResponse)
            {
                return res;
            }
            return RouteResponse.success(res);
        }catch(exp){
            return RouteResponse.failed(exp,exp.message,'');
        }
    }
}

export const routeExecutor=new RouteExecutor();
