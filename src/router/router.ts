import { IOriModel } from "../..";
import { getAppContext } from "../applicationContext";
import ModelService from "../decorators/modelService";
import ExtrnalService, { HttpMethod } from "../models/extrnalService";
import InternalService from "../models/internalService";
import MessageModel from "../models/messageModel";
import PackageIndex from "../models/packageIndex";
import RouteResponse from "../models/routeResponse";
import UploadModel from "../models/uploadModel";
import OdataModel from "./odataModel";
import RouteErrorMessage from "./routeErrorMessage"; 
import RouteService, { RouteType } from "./routeService";
import UploadService from "./uploadService";

export default class Router
{  
  //static routes = new Map<String,RouteService>();  
  private static get routes()
  {
    return getAppContext().routes;
  }
  static getModel(name:string)
  {
    return ModelService.getModel(name)
  }
  static getDomains()
  {
    return Array.from(this.routes.keys() ).map(p=>p+'')
  }
  static getExternalServices(domain:string)
  {
    return Array.from(this.routes.get(domain).externalServices.keys() ) .map(p=>p+'')

  }
  static getRouteData(domain:string , service:string): ExtrnalService|ExtrnalService[]
  {
    if(!this.routes.get(domain))return null;
    var route= this.routes.get(domain) ;
    if(!route.externalServices.get(service) )return null;
    return route.externalServices.get(service);
  } 
  static addExternalRoute(domain:string , service:string , data:ExtrnalService)
  {
    if(!this.routes.get(domain))this.routes.set(domain,new RouteService());
    let srv=this.routes.get(domain).externalServices.get(service);
    if(srv)
    { 
      if(Array.isArray(srv))
      {
        if(srv.filter(p=>p.method==HttpMethod.None || p.method==data.method)[0] || data.method==HttpMethod.None)
          throw 'Duplicated Service : '+ domain+'/'+service
        srv.push(data)
      }
      else
      { 
        if(srv.method==HttpMethod.None || srv.method==data.method || data.method==HttpMethod.None)
          throw 'Duplicated Service : '+ domain+'/'+service
        this.routes.get(domain).externalServices.set(service,[srv,data])
      }
    }
    else
    {
      this.routes.get(domain).externalServices.set(service,data)  ;
    } 
  }
  static addInternalRoute(domain:string , service:string , data:InternalService)
  {
    if(!this.routes.get(domain))this.routes.set(domain,new RouteService());
    this.routes.get(domain).services.set(service,data) ;
  }
  static async setMQSender(mqAddress:string,index:PackageIndex)
  {
    var domain=index.name;
    if(!this.routes.get(domain))return null;
    var service=this.routes.get(domain); 
    await service.setupMQSender(mqAddress,index);

  }
  static async setMQReciver(mqAddress:string,index:PackageIndex,maxProcess:number)
  {
    var domain=index.name;
    if(!this.routes.get(domain))return null;
    var service=this.routes.get(domain); 
    await service.setupMQReciver(mqAddress,index,maxProcess);
  }
  static setInstance(index:PackageIndex)
  {
    var domain=index.name;
    if(!this.routes.get(domain))return null;
    var service=this.routes.get(domain) 
    service.services.forEach( (value: InternalService) => {
       
      value.function=index[value.functionName]
      value.parent=index;
    }) 
    service.externalServices.forEach((value: ExtrnalService|ExtrnalService[]) =>{
      if(Array.isArray(value))
      {
        value.forEach((srv: ExtrnalService, ) =>{

          srv.function=index[srv.functionName];
          srv.parent=index;  
        })
      }
      else
      {
        if(index[value.functionName])
        {  
          value.function=index[value.functionName];
          value.parent=index;        
       }
      }
    }) 

  }
  static async runInternal(domain:string ,service:string ,message:MessageModel,event?:(RouteResponse)=>void,eventKey?:any ):Promise<RouteResponse>
  { 
     
    if(domain==null || !this.routes.get(domain))
    {
      return new RouteResponse({error: RouteErrorMessage.domainNotExist});
    }  
    if( !this.routes.get(domain)?.services.get(service))
    {
      return new RouteResponse({error: RouteErrorMessage.serviceNotExist});
    }
    var d=this.routes.get(domain);
    if(d.type==RouteType.MQSender)
    {
      return await d.sendMessage(true,domain,service,message)
    }
    var s= d?.services.get(service) ;
    if(s==null) return new RouteResponse({error: RouteErrorMessage.serviceNotExist});
    var data:any[]=[];
    for(var arg of s.args)
    { 
      var dt:any=null; 
      if(message.data)
      {
        dt=message.data[arg.name]
      }
      if(arg.isSession)
      {
        dt=message.session;
      }
      if(arg.isEvent)
      {
        dt=(res:any)=>{
            if(res instanceof RouteResponse)
            {
              return event(res) ;
            }
            return event(RouteResponse.success(res)); 
        }
         
      } 
      if(arg.isEventKey)
      {
        dt=eventKey;
      }  
      if(arg.isRequired && !dt)
      { 
        return RouteResponse.failed(null,arg.name+' required','')
      }
      if(dt || arg.isRequired)
      {
        if(arg.type || arg.basicType)
        {
          if(arg.isArray)
          {
            if(!Array.isArray(dt))return RouteResponse.failed({error:validate,name:arg.name},'parameter validation',RouteErrorMessage.validationError)
            let arr= []
            if(arg.type) arr=dt.map(a=>new (arg.type)(a)) ; 
            else arr=dt.map(a=>  (arg.basicType)(a));
            
            dt=arr;
          }
          else
          { 
              if(arg.type ) 
              {
                if(arg.type.name!='Function')
                {
                  dt=new (arg.type)(dt); 
                }

              }
              else dt=(arg.basicType)(dt); 
            if(dt instanceof IOriModel)
            { 
              var validate=  dt.isValid();  
              if(validate!==true)
              {
                return RouteResponse.failed({error:validate,name:arg.name},'parameter validation',RouteErrorMessage.validationError)
              }
              
            }
          }
          
        }
      }
      data.push(dt);

    }
    data.push(s.parent)
    try{
      var res =await  s.parent[s.functionName](...data) ;
      if(res instanceof RouteResponse)
      {
        return res;
      }
      return RouteResponse.success(res);
    }catch(exp){
      return RouteResponse.failed(exp,exp.message,'')
    }
  }
  static async runExternal(domain:string ,service:string ,message:MessageModel,route:string,httpMethod:string ,event?:(data:RouteResponse,reject?:boolean)=>void,eventKey?:any  ):Promise<RouteResponse>
  { 
    
    if(domain==null || !this.routes.get(domain))
    {
      return new RouteResponse({error: RouteErrorMessage.domainNotExist});
    }  
    if( !this.routes.get(domain)?.externalServices.get(service))
    {
      return new RouteResponse({error: RouteErrorMessage.serviceNotExist});
    }
    var d=this.routes.get(domain);
    
    if(d.type==RouteType.MQSender)
    {
      return await d.sendMessage(false,domain,service,message,route,method)
    }

    var existService=d?.externalServices.get(service);
    var srv:ExtrnalService  ;
    if(Array.isArray(existService))
    {
      srv=existService.filter(p=>p.method==httpMethod)[0];
      if(!srv)
      {
        return new RouteResponse({error: RouteErrorMessage.serviceNotExist});
      }
    }
    else
    {
      srv=existService;
    }

    var routeData=srv.validateRoute(route);
    if(!routeData) return new RouteResponse({error: RouteErrorMessage.serviceNotExist}); 
    for(var param in routeData)
    {
      message.data[param]=routeData[param];
    }
    var method=srv.method??getAppContext().config?.defaultMethod;
    if(method && method!=HttpMethod.None && method!=httpMethod)
    {
      return new RouteResponse({error: RouteErrorMessage.serviceNotExist});
    }
    if(srv==null) return new RouteResponse({error: RouteErrorMessage.serviceNotExist});
    var data:any[]=[];
    for(var arg of srv.args)
    {
      
      var dt:any=null; 
      if(message.data)
      {
        dt=message.data[arg.name]
      }
      if(arg.isSession)
      {
        dt=message.session;
      }
      if(arg.isOdata)
      {
        dt=new OdataModel(message.data) ;
      }
      if(arg.isEventKey)
      {
        dt=eventKey;
      }
      if(arg.isEvent)
      {
        dt=(res:any,reject?:boolean)=>{
            if(res instanceof RouteResponse)
            {
              return event(res,reject) ;
            }
            return event(RouteResponse.success(res),reject); 
        }
      }
      if(arg.isRequired && !dt)
      { 
        return RouteResponse.failed(null,'['+arg.name+', required],','')
      }
      if(dt || arg.isRequired)
      {
        if(arg.type || arg.basicType)
        { 
          if(arg.isArray)
          {
            if(!Array.isArray(dt))
            { 
              return RouteResponse.failed({error:validate,name:arg.name},'parameter validation',RouteErrorMessage.validationError)
            }
            let arr= []
            if(arg.type) arr=dt.map(a=>new (arg.type)(a)) ; 
            else arr=dt.map(a=>  (arg.basicType)(a));
            
            dt=arr;
          }
          else
          {
            if(arg.type) 
            {
              if(arg.type.name!='Function')
              {
                dt=new (arg.type)(dt); 
              }
            }
            else dt=(arg.basicType)(dt); 
            if(dt instanceof IOriModel)
            { 
              var validate=  dt.isValid();
              if(validate!==true)
              {
                throw validate
                // return  RouteResponse.failed({error:validate,name:arg.name},'parameter validation',RouteErrorMessage.validationError)
              }
              
            }
          }
        }
      }
      data.push(dt);

    }
    data.push(srv.parent)
    try{
      var res =await  srv.parent[srv.functionName](...data) ;
      if(res instanceof RouteResponse)
      {
        return res;
      }
      return RouteResponse.success(res);
    }catch(exp){
      return RouteResponse.failed(exp,exp.message,'')
    }
  }
}
