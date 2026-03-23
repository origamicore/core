import ArgModel from "../models/argModel";
import ExternalService from "../models/externalService";
import InternalService from "../models/internalService";
import MessageModel from "../models/messageModel";
import RouteResponse from "../models/routeResponse";
import OdataModel from "./odataModel";
import RouteErrorMessage from "./routeErrorMessage";
import { routeValidator } from "./routeValidator";

export default class RouteArgumentResolver
{
    resolveInternal(service:InternalService,message:MessageModel,event?:(data:RouteResponse)=>void,eventKey?:any):any[]|RouteResponse
    {
        let data:any[]=[];
        for(let arg of service.args)
        {
            let dt=this.readBaseValue(arg,message);
            if(arg.isSession)dt=message.session;
            if(arg.isEvent)dt=this.toInternalEvent(event);
            if(arg.isEventKey)dt=eventKey;

            let requiredError=routeValidator.validateRequired(arg,dt);
            if(requiredError)
            {
                return RouteResponse.failed(null,requiredError,'');
            }

            let converted=this.convertArgument(arg,dt);
            if(converted instanceof RouteResponse)
            {
                return converted;
            }
            data.push(converted);
        }
        return data;
    }

    resolveExternal(service:ExternalService,message:MessageModel,event?:(data:RouteResponse,reject?:boolean)=>void,eventKey?:any):any[]|RouteResponse
    {
        let data:any[]=[];
        for(let arg of service.args)
        {
            let dt=this.readBaseValue(arg,message);
            if(arg.isSession)dt=message.session;
            if(arg.isOdata)dt=new OdataModel(message.data);
            if(arg.isEventKey)dt=eventKey;
            if(arg.isEvent)dt=this.toExternalEvent(event);

            let requiredError=routeValidator.validateRequiredExternal(arg,dt);
            if(requiredError)
            {
                return RouteResponse.failed(null,requiredError,'');
            }

            let converted=this.convertArgument(arg,dt,true);
            if(converted instanceof RouteResponse)
            {
                return converted;
            }
            data.push(converted);
        }
        return data;
    }

    applyRouteParams(message:MessageModel,service:ExternalService,route:string)
    {
        let routeData=service.validateRoute(route);
        if(!routeData)return false;
        message.data??={};
        for(let param in routeData)
        {
            message.data[param]=routeData[param];
        }
        return true;
    }

    private readBaseValue(arg:ArgModel,message:MessageModel)
    {
        if(!message.data)return null;
        return message.data[arg.name];
    }

    private convertArgument(arg:ArgModel,dt:any,isExternal:boolean=false):any|RouteResponse
    {
        if(!(dt || arg.isRequired))
        {
            return dt;
        }

        if(!(arg.type || arg.basicType))
        {
            return dt;
        }

        if(arg.isArray)
        {
            if(!Array.isArray(dt))
            {
                return RouteResponse.failed({error:'validate',name:arg.name},'parameter validation',RouteErrorMessage.validationError);
            }
            let arr:any[]=[];
            if(arg.type)arr=dt.map(a=>new (arg.type)(a));
            else arr=dt.map(a=>(arg.basicType)(a));
            return arr;
        }

        if(arg.type)
        {
            if(arg.type.name!='Function')
            {
                dt=new (arg.type)(dt);
            }
        }
        else
        {
            dt=(arg.basicType)(dt);
        }

        let validationError=routeValidator.validateConvertedArgument(arg,dt);
        if(validationError)
        {
            if(isExternal)
            {
                throw validationError.data.error;
            }
            return RouteResponse.failed(validationError.data,validationError.message,validationError.code);
        }

        return dt;
    }

    private toInternalEvent(event?:(data:RouteResponse)=>void)
    {
        return (res:any)=>{
            if(res instanceof RouteResponse)
            {
                return event(res);
            }
            return event(RouteResponse.success(res));
        };
    }

    private toExternalEvent(event?:(data:RouteResponse,reject?:boolean)=>void)
    {
        return (res:any,reject?:boolean)=>{
            if(res instanceof RouteResponse)
            {
                return event(res,reject);
            }
            return event(RouteResponse.success(res),reject);
        };
    }
}

export const routeArgumentResolver=new RouteArgumentResolver();
