 
import { DefaultFunction } from "../models/defaultFunction";
import ExternalService from "../models/externalService";
import InternalService from "../models/internalService";
import RabbitMQReceiver from "../mqServices/rabbitMQReceiver";
import RabbitMQSender from "../mqServices/rabbitMQSender";
import {MessageModel, PackageIndex , RouteResponse } from "../..";

export enum RouteType
{
    None=0,
    MQReceiver=1,
    MQReciver=1,
    MQSender=2
}
export default class RouteService
{
    services = new Map<String,InternalService>() ;
    externalServices=new Map<String,ExternalService|ExternalService[]>();
    type:RouteType=RouteType.None;
    sender:RabbitMQSender;
    async setupMQReceiver(mqAddress:string,instance:PackageIndex,maxProcess:number)
    {
        this.type=RouteType.MQReceiver;
        let mq= new RabbitMQReceiver(mqAddress,instance.name,maxProcess);
        await mq.connect()
    }
    async setupMQReciver(mqAddress:string,instance:PackageIndex,maxProcess:number)
    {
        await this.setupMQReceiver(mqAddress,instance,maxProcess);
    }
    async setupMQSender(mqAddress:string,instance:PackageIndex)
    {
        this.type=RouteType.MQSender;
        this.sender= new RabbitMQSender(mqAddress,instance.name);
        await this.sender.connect() 
    }
    async sendMessage(isInternal:boolean,domain:string,service:string,message:MessageModel,route?:string,method?: string)
    {
        let obj:any={
            isInternal,domain,service,message,route,method,
        }
        return new RouteResponse(await this.sender.run(obj)) 
    }
}
