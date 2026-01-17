import { PeerRole, QualityLayer, ConnectionState } from './enums';
export interface StreamingConfig {
    signalingUrl: string;
    iceServers?: RTCIceServer[];
}
export interface StreamingEvents {
    onConnect?: () => void;
    onDisconnect?: () => void;
    onConnectionStateChange?: (state: ConnectionState) => void;
    onRemoteStream?: (stream: MediaStream, peerId: string) => void;
    onLocalStream?: (stream: MediaStream) => void;
    onStats?: (stats: NetworkStats) => void;
    onError?: (error: Error) => void;
}
export interface NetworkStats {
    bandwidth: number;
    packetLoss: number;
    rtt: number;
    quality: QualityLayer | 'unknown';
    timestamp: number;
}
export interface SimulcastConfig {
    enabled: boolean;
    layers: SimulcastLayer[];
}
export interface SimulcastLayer {
    rid: QualityLayer;
    maxBitrate: number;
    scaleResolutionDownBy: number;
    maxFramerate?: number;
}
export interface SignalingMessage {
    type: string;
    room?: string;
    from?: string;
    to?: string;
    data?: any;
}
export interface RoomInfo {
    id: string;
    participants: number;
    createdAt: number;
}
export interface PeerInfo {
    id: string;
    role: PeerRole;
    joinedAt: number;
}
