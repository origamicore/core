import ExternalService from "../models/externalService";
import InternalService from "../models/internalService";
import RabbitMQReceiver from "../mqServices/rabbitMQReceiver";
import RabbitMQSender from "../mqServices/rabbitMQSender";
import { MessageModel, ModuleInstance, RouteResponse } from "../..";

export enum RouteType {
    None = 0,
    MQReceiver = 1,
    MQReciver = 1,
    MQSender = 2,
}

class RouteRuntime {
    services = new Map<String, InternalService>();
    externalServices = new Map<String, ExternalService | ExternalService[]>();
    type: RouteType = RouteType.None;
    sender: RabbitMQSender;

    async setupMQReceiver(mqAddress: string, instance: ModuleInstance, maxProcess: number) {
        this.type = RouteType.MQReceiver;
        let mq = new RabbitMQReceiver(mqAddress, instance.name, maxProcess);
        await mq.connect();
    }

    async setupMQReciver(mqAddress: string, instance: ModuleInstance, maxProcess: number) {
        await this.setupMQReceiver(mqAddress, instance, maxProcess);
    }

    async setupMQSender(mqAddress: string, instance: ModuleInstance) {
        this.type = RouteType.MQSender;
        this.sender = new RabbitMQSender(mqAddress, instance.name);
        await this.sender.connect();
    }

    async sendMessage(isInternal: boolean, domain: string, service: string, message: MessageModel, route?: string, method?: string) {
        let obj: any = {
            isInternal,
            domain,
            service,
            message,
            route,
            method,
        };
        return new RouteResponse(await this.sender.run(obj));
    }
}

export default RouteRuntime;
export { RouteRuntime, RouteRuntime as RouteService };
