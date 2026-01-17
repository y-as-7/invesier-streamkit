import {
  StreamingConfig,
  StreamingEvents,
  NetworkStats,
  SimulcastLayer,
  SignalingMessage,
  PeerRole,
  QualityLayer,
  ConnectionState,
  MessageType
} from './types'

export class StreamingClient {
  private ws: WebSocket | null = null
  private pc: RTCPeerConnection | null = null
  private localStream: MediaStream | null = null
  private config: StreamingConfig
  private events: StreamingEvents
  private peerId: string
  private roomId: string = ''
  private role: PeerRole = PeerRole.SUBSCRIBER
  private state: ConnectionState = ConnectionState.DISCONNECTED

  constructor(config: StreamingConfig, events: StreamingEvents = {}) {
    this.config = config
    this.events = events
    this.peerId = `sdk-${Math.random().toString(36).substr(2, 9)}`
  }

  async publishStream(roomId: string, simulcast: boolean = true): Promise<void> {
    this.roomId = roomId
    this.role = PeerRole.PUBLISHER

    this.localStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: true
    })

    this.events.onLocalStream?.(this.localStream)

    await this.connectSignaling(PeerRole.PUBLISHER)
    await this.createPeerConnection()

    if (this.localStream && this.pc) {
      for (const track of this.localStream.getTracks()) {
        const sender = this.pc.addTrack(track, this.localStream)

        if (simulcast && track.kind === 'video') {
          await this.enableSimulcast(sender)
        }
      }
    }
  }

  async watchStream(roomId: string): Promise<void> {
    this.roomId = roomId
    this.role = PeerRole.SUBSCRIBER
    await this.connectSignaling(PeerRole.SUBSCRIBER)
    await this.createPeerConnection()
  }

  private async enableSimulcast(sender: RTCRtpSender): Promise<void> {
    const params = sender.getParameters()
    
    const layers: SimulcastLayer[] = [
      { 
        rid: QualityLayer.FULL, 
        maxBitrate: 2500000, 
        scaleResolutionDownBy: 1.0, 
        maxFramerate: 30 
      },
      { 
        rid: QualityLayer.HALF, 
        maxBitrate: 1200000, 
        scaleResolutionDownBy: 2.0, 
        maxFramerate: 30 
      },
      { 
        rid: QualityLayer.QUARTER, 
        maxBitrate: 500000, 
        scaleResolutionDownBy: 4.0, 
        maxFramerate: 24 
      }
    ]

    params.encodings = layers.map(layer => ({
      rid: layer.rid,
      maxBitrate: layer.maxBitrate,
      scaleResolutionDownBy: layer.scaleResolutionDownBy,
      maxFramerate: layer.maxFramerate
    }))

    await sender.setParameters(params)
  }

  private async connectSignaling(role: PeerRole): Promise<void> {
    return new Promise((resolve, reject) => {
      this.setState(ConnectionState.CONNECTING)
      this.ws = new WebSocket(this.config.signalingUrl)

      this.ws.onopen = () => {
        this.sendMessage({
          type: MessageType.JOIN,
          room: this.roomId,
          from: this.peerId,
          data: { role }
        })
        this.setState(ConnectionState.CONNECTED)
        this.events.onConnect?.()
        resolve()
      }

      this.ws.onerror = (error) => {
        this.setState(ConnectionState.FAILED)
        this.events.onError?.(new Error('WebSocket connection failed'))
        reject(error)
      }

      this.ws.onmessage = (event) => {
        const message: SignalingMessage = JSON.parse(event.data)
        this.handleSignalingMessage(message)
      }

      this.ws.onclose = () => {
        this.setState(ConnectionState.DISCONNECTED)
        this.events.onDisconnect?.()
      }
    })
  }

  private async createPeerConnection(): Promise<void> {
    const iceServers = this.config.iceServers || [
      { urls: 'stun:stun.l.google.com:19302' }
    ]

    this.pc = new RTCPeerConnection({ iceServers })

    this.pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendMessage({
          type: MessageType.CANDIDATE,
          room: this.roomId,
          from: this.peerId,
          data: event.candidate
        })
      }
    }

    this.pc.ontrack = (event) => {
      if (event.streams[0]) {
        this.events.onRemoteStream?.(event.streams[0], this.peerId)
      }
    }
  }

  private async handleSignalingMessage(message: SignalingMessage): Promise<void> {
    switch (message.type) {
      case MessageType.OFFER:
        if (this.pc) {
          await this.pc.setRemoteDescription(new RTCSessionDescription(message.data))
          const answer = await this.pc.createAnswer()
          await this.pc.setLocalDescription(answer)
          this.sendMessage({
            type: MessageType.ANSWER,
            room: this.roomId,
            from: this.peerId,
            to: message.from,
            data: answer
          })
        }
        break

      case MessageType.ANSWER:
        if (this.pc) {
          await this.pc.setRemoteDescription(new RTCSessionDescription(message.data))
        }
        break

      case MessageType.CANDIDATE:
        if (this.pc) {
          await this.pc.addIceCandidate(new RTCIceCandidate(message.data))
        }
        break
    }
  }

  private sendMessage(message: SignalingMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message))
    }
  }

  private setState(state: ConnectionState): void {
    this.state = state
    this.events.onConnectionStateChange?.(state)
  }

  public getLocalStream(): MediaStream | null {
    return this.localStream
  }

  public getConnectionState(): ConnectionState {
    return this.state
  }

  public getPeerId(): string {
    return this.peerId
  }

  public getRoomId(): string {
    return this.roomId
  }

  public getRole(): PeerRole {
    return this.role
  }

  public disconnect(): void {
    this.ws?.close()
    this.pc?.close()
    this.localStream?.getTracks().forEach(track => track.stop())
    this.setState(ConnectionState.DISCONNECTED)
  }
}

export function createStreamingClient(
  config: StreamingConfig,
  events?: StreamingEvents
): StreamingClient {
  return new StreamingClient(config, events)
}

export * from './types'
