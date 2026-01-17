"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageType = exports.ConnectionState = exports.QualityLayer = exports.PeerRole = void 0;
var PeerRole;
(function (PeerRole) {
    PeerRole["PUBLISHER"] = "publisher";
    PeerRole["SUBSCRIBER"] = "subscriber";
})(PeerRole || (exports.PeerRole = PeerRole = {}));
var QualityLayer;
(function (QualityLayer) {
    QualityLayer["FULL"] = "f";
    QualityLayer["HALF"] = "h";
    QualityLayer["QUARTER"] = "q";
})(QualityLayer || (exports.QualityLayer = QualityLayer = {}));
var ConnectionState;
(function (ConnectionState) {
    ConnectionState["DISCONNECTED"] = "disconnected";
    ConnectionState["CONNECTING"] = "connecting";
    ConnectionState["CONNECTED"] = "connected";
    ConnectionState["FAILED"] = "failed";
})(ConnectionState || (exports.ConnectionState = ConnectionState = {}));
var MessageType;
(function (MessageType) {
    MessageType["JOIN"] = "join";
    MessageType["LEAVE"] = "leave";
    MessageType["OFFER"] = "offer";
    MessageType["ANSWER"] = "answer";
    MessageType["CANDIDATE"] = "candidate";
    MessageType["STATS"] = "stats";
    MessageType["JOINED"] = "joined";
    MessageType["PEER_JOINED"] = "peer-joined";
    MessageType["PEER_LEFT"] = "peer-left";
})(MessageType || (exports.MessageType = MessageType = {}));
