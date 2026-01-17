export enum PeerRole {
  PUBLISHER = 'publisher',
  SUBSCRIBER = 'subscriber'
}

export enum QualityLayer {
  FULL = 'f',
  HALF = 'h',
  QUARTER = 'q'
}

export enum ConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  FAILED = 'failed'
}

export enum MessageType {
  JOIN = 'join',
  LEAVE = 'leave',
  OFFER = 'offer',
  ANSWER = 'answer',
  CANDIDATE = 'candidate',
  STATS = 'stats',
  JOINED = 'joined',
  PEER_JOINED = 'peer-joined',
  PEER_LEFT = 'peer-left'
}
