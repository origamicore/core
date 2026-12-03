import ArgModel from "./argModel"; 
import { DefaultFunction } from "./defaultFunction";

export enum HttpMethod
{
    Get="GET",
    Post="POST",
    Put="PUT",
    Delete="DELETE",
    None="None",
} 

class ExternalService
{
    routeMap:{isParam:boolean,name:string}[]=[]
    parent:any;
    providerType?:new (...args:any[])=>any;
    functionName:string;
    function:Function ; 
    isPublic:boolean=true; 
    isEvent:boolean=false; 
    roles:number[]=[]; 
    args:ArgModel[]=[];
    maxUploadSize:number=0;
    method:HttpMethod;
    public constructor(
        fields?: { 
            functionName?: string
            function?: DefaultFunction
            isPublic?: boolean
            isEvent?: boolean
            roles?: number[]  
            args?: ArgModel[]  
            maxUploadSize?:number
            parent?:any;
            providerType?:new (...args:any[])=>any;
            method:HttpMethod; 
            route?:string;
        }) {
        if (fields) Object.assign(this, fields);
        if(fields?.route)
        {
            var split=fields.route.split('/')
            for(var r of split)
            {
                if(r[0]==':')
                {
                    this.routeMap.push({isParam:true,name:r.substring(1,r.length)});
                }
                else
                {
                    this.routeMap.push({isParam:false,name:r});
                }
            }
        }
    }
    validateRoute(route:string):any|false
    {
        var split=route.split('/');
        if(split.length!=this.routeMap.length+3) return false;
        var obj={};
        for(var i=3;i<split.length;i++)
        {
            var routeData=this.routeMap[i-3];
            if(routeData.isParam)
            {
                obj[routeData.name]=split[i]
            }
            else
            {
                if(routeData.name!=split[i])return false;
            }
        }
        return obj;
    }
}

export default ExternalService;
export { ExternalService, ExternalService as ExtrnalService };
