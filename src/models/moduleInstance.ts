import ModuleConfig from "./moduleConfig";

interface ModuleInstance {
    name: string;
    jsonConfig?(moduleConfig: ModuleConfig): Promise<void> | void;
    start(): Promise<void>;
    restart(): Promise<void>;
    stop(): Promise<void>;
}

export default ModuleInstance;
export type { ModuleInstance, ModuleInstance as PackageIndex };
