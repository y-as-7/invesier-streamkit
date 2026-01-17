import { StreamingConfig, StreamingEvents, PeerRole, ConnectionState } from './types';
export declare class StreamingClient {
    private ws;
    private pc;
    private localStream;
    private config;
    private events;
    private peerId;
    private roomId;
    private role;
    private state;
    constructor(config: StreamingConfig, events?: StreamingEvents);
    publishStream(roomId: string, simulcast?: boolean): Promise<void>;
    watchStream(roomId: string): Promise<void>;
    private enableSimulcast;
    private connectSignaling;
    private createPeerConnection;
    private handleSignalingMessage;
    private sendMessage;
    private setState;
    getLocalStream(): MediaStream | null;
    getConnectionState(): ConnectionState;
    getPeerId(): string;
    getRoomId(): string;
    getRole(): PeerRole;
    disconnect(): void;
}
export declare function createStreamingClient(config: StreamingConfig, events?: StreamingEvents): StreamingClient;
export * from './types';
