import ModelRegistry from "../decorators/modelRegistry";
import ExternalService from "../models/externalService";
import MessageModel from "../models/messageModel";
import ModuleInstance from "../models/moduleInstance";
import RouteResponse from "../models/routeResponse";
import { routeDispatcher } from "./routeDispatcher";
import { routeInstanceBinder } from "./routeInstanceBinder";
import { routeRegistry } from "./routeRegistry";
import { routeTransportBridge } from "./routeTransportBridge";

export default class Router
{
  static getModel(name:string)
  {
    return ModelRegistry.getModel(name);
  }

  static getDomains()
  {
    return routeRegistry.getDomains();
  }

  static getExternalServices(domain:string)
  {
    return routeRegistry.getExternalServices(domain);
  }

  static getRouteData(domain:string , service:string): ExternalService|ExternalService[]
  {
    return routeRegistry.getRouteData(domain,service);
  }

  static addExternalRoute(domain:string , service:string , data:ExternalService)
  {
    routeRegistry.addExternalRoute(domain,service,data);
  }

  static addInternalRoute(domain:string , service:string , data:any)
  {
    routeRegistry.addInternalRoute(domain,service,data);
  }

  static async setMQSender(mqAddress:string,index:ModuleInstance)
  {
    return await routeTransportBridge.setMQSender(mqAddress,index);
  }

  static async setMQReceiver(mqAddress:string,index:ModuleInstance,maxProcess:number)
  {
    return await routeTransportBridge.setMQReceiver(mqAddress,index,maxProcess);
  }

  static async setMQReciver(mqAddress:string,index:ModuleInstance,maxProcess:number)
  {
    return await this.setMQReceiver(mqAddress,index,maxProcess);
  }

  static setInstance(index:ModuleInstance)
  {
    return routeInstanceBinder.bind(index);
  }

  static async runInternal(domain:string ,service:string ,message:MessageModel,event?:(RouteResponse)=>void,eventKey?:any ):Promise<RouteResponse>
  {
    return await routeDispatcher.runInternal(domain,service,message,event,eventKey);
  }

  static async runExternal(domain:string ,service:string ,message:MessageModel,route:string,httpMethod:string ,event?:(data:RouteResponse,reject?:boolean)=>void,eventKey?:any  ):Promise<RouteResponse>
  {
    return await routeDispatcher.runExternal(domain,service,message,route,httpMethod,event,eventKey);
  }
}

