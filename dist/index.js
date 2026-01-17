"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StreamingClient = void 0;
exports.createStreamingClient = createStreamingClient;
const types_1 = require("./types");
class StreamingClient {
    constructor(config, events = {}) {
        this.ws = null;
        this.pc = null;
        this.localStream = null;
        this.roomId = '';
        this.role = types_1.PeerRole.SUBSCRIBER;
        this.state = types_1.ConnectionState.DISCONNECTED;
        this.config = config;
        this.events = events;
        this.peerId = `sdk-${Math.random().toString(36).substr(2, 9)}`;
    }
    async publishStream(roomId, simulcast = true) {
        this.roomId = roomId;
        this.role = types_1.PeerRole.PUBLISHER;
        this.localStream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1920 }, height: { ideal: 1080 } },
            audio: true
        });
        this.events.onLocalStream?.(this.localStream);
        await this.connectSignaling(types_1.PeerRole.PUBLISHER);
        await this.createPeerConnection();
        if (this.localStream && this.pc) {
            for (const track of this.localStream.getTracks()) {
                const sender = this.pc.addTrack(track, this.localStream);
                if (simulcast && track.kind === 'video') {
                    await this.enableSimulcast(sender);
                }
            }
        }
    }
    async watchStream(roomId) {
        this.roomId = roomId;
        this.role = types_1.PeerRole.SUBSCRIBER;
        await this.connectSignaling(types_1.PeerRole.SUBSCRIBER);
        await this.createPeerConnection();
    }
    async enableSimulcast(sender) {
        const params = sender.getParameters();
        const layers = [
            {
                rid: types_1.QualityLayer.FULL,
                maxBitrate: 2500000,
                scaleResolutionDownBy: 1.0,
                maxFramerate: 30
            },
            {
                rid: types_1.QualityLayer.HALF,
                maxBitrate: 1200000,
                scaleResolutionDownBy: 2.0,
                maxFramerate: 30
            },
            {
                rid: types_1.QualityLayer.QUARTER,
                maxBitrate: 500000,
                scaleResolutionDownBy: 4.0,
                maxFramerate: 24
            }
        ];
        params.encodings = layers.map(layer => ({
            rid: layer.rid,
            maxBitrate: layer.maxBitrate,
            scaleResolutionDownBy: layer.scaleResolutionDownBy,
            maxFramerate: layer.maxFramerate
        }));
        await sender.setParameters(params);
    }
    async connectSignaling(role) {
        return new Promise((resolve, reject) => {
            this.setState(types_1.ConnectionState.CONNECTING);
            this.ws = new WebSocket(this.config.signalingUrl);
            this.ws.onopen = () => {
                this.sendMessage({
                    type: types_1.MessageType.JOIN,
                    room: this.roomId,
                    from: this.peerId,
                    data: { role }
                });
                this.setState(types_1.ConnectionState.CONNECTED);
                this.events.onConnect?.();
                resolve();
            };
            this.ws.onerror = (error) => {
                this.setState(types_1.ConnectionState.FAILED);
                this.events.onError?.(new Error('WebSocket connection failed'));
                reject(error);
            };
            this.ws.onmessage = (event) => {
                const message = JSON.parse(event.data);
                this.handleSignalingMessage(message);
            };
            this.ws.onclose = () => {
                this.setState(types_1.ConnectionState.DISCONNECTED);
                this.events.onDisconnect?.();
            };
        });
    }
    async createPeerConnection() {
        const iceServers = this.config.iceServers || [
            { urls: 'stun:stun.l.google.com:19302' }
        ];
        this.pc = new RTCPeerConnection({ iceServers });
        this.pc.onicecandidate = (event) => {
            if (event.candidate) {
                this.sendMessage({
                    type: types_1.MessageType.CANDIDATE,
                    room: this.roomId,
                    from: this.peerId,
                    data: event.candidate
                });
            }
        };
        this.pc.ontrack = (event) => {
            if (event.streams[0]) {
                this.events.onRemoteStream?.(event.streams[0], this.peerId);
            }
        };
    }
    async handleSignalingMessage(message) {
        switch (message.type) {
            case types_1.MessageType.OFFER:
                if (this.pc) {
                    await this.pc.setRemoteDescription(new RTCSessionDescription(message.data));
                    const answer = await this.pc.createAnswer();
                    await this.pc.setLocalDescription(answer);
                    this.sendMessage({
                        type: types_1.MessageType.ANSWER,
                        room: this.roomId,
                        from: this.peerId,
                        to: message.from,
                        data: answer
                    });
                }
                break;
            case types_1.MessageType.ANSWER:
                if (this.pc) {
                    await this.pc.setRemoteDescription(new RTCSessionDescription(message.data));
                }
                break;
            case types_1.MessageType.CANDIDATE:
                if (this.pc) {
                    await this.pc.addIceCandidate(new RTCIceCandidate(message.data));
                }
                break;
        }
    }
    sendMessage(message) {
        if (this.ws?.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(message));
        }
    }
    setState(state) {
        this.state = state;
        this.events.onConnectionStateChange?.(state);
    }
    getLocalStream() {
        return this.localStream;
    }
    getConnectionState() {
        return this.state;
    }
    getPeerId() {
        return this.peerId;
    }
    getRoomId() {
        return this.roomId;
    }
    getRole() {
        return this.role;
    }
    disconnect() {
        this.ws?.close();
        this.pc?.close();
        this.localStream?.getTracks().forEach(track => track.stop());
        this.setState(types_1.ConnectionState.DISCONNECTED);
    }
}
exports.StreamingClient = StreamingClient;
function createStreamingClient(config, events) {
    return new StreamingClient(config, events);
}
__exportStar(require("./types"), exports);
