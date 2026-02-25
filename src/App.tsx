import { useState, useEffect, useRef } from 'react';
import { UnifiedSDK } from '@omicc/unified-sdk';
import { VendorType, UnifiedEventType, CallStateType } from '@omicc/unified-sdk/types';
import type { UnifiedEvent } from '@omicc/unified-sdk/types';
import './App.css';

interface CallState {
  legId: string | null;
  interactionId: string | null;
  state: CallStateType | null;
  destination: string;
}

interface EventLog {
  id: string;
  timestamp: number;
  type: string;
  data: UnifiedEvent;
}

function App() {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [destination, setDestination] = useState('');
  const [callState, setCallState] = useState<CallState>({
    legId: null,
    interactionId: null,
    state: null,
    destination: '',
  });
  const [events, setEvents] = useState<EventLog[]>([]);
  const [config, setConfig] = useState({
    serverUrl: 'ws://101.99.20.58:7080',
    user: '100000',
    password: 'YzIyNGJhMjJiYWMzMmE4ZjY=',
    realm: 'superxayah.metechvn.com',
  });

  const sdkRef = useRef<UnifiedSDK | null>(null);

  useEffect(() => {
    sdkRef.current = UnifiedSDK.getInstance();

    return () => {
      if (sdkRef.current) {
        sdkRef.current.destroy();
      }
    };
  }, []);

  const addEvent = (event: UnifiedEvent) => {
    const eventLog: EventLog = {
      id: event.eventId,
      timestamp: event.timestamp,
      type: event.eventType,
      data: event,
    };
    setEvents((prev) => [eventLog, ...prev].slice(0, 50));
  };

  const handleConnect = async () => {
    if (!sdkRef.current) return;

    setIsConnecting(true);
    try {
      sdkRef.current.on(UnifiedEventType.SDK_READY, (event) => {
        addEvent(event);
        setIsConnected(true);
      });

      sdkRef.current.on(UnifiedEventType.CALL_CREATED, (event) => {
        addEvent(event);
        if ('legId' in event && 'interactionId' in event) {
          setCallState({
            legId: event.legId,
            interactionId: event.interactionId,
            state: CallStateType.RINGING,
            destination,
          });
        }
      });

      sdkRef.current.on(UnifiedEventType.CALL_PROGRESSING, addEvent);

      sdkRef.current.on(UnifiedEventType.CALL_CONNECTED, (event) => {
        addEvent(event);
        setCallState((prev) => ({ ...prev, state: CallStateType.CONNECTED }));
      });

      sdkRef.current.on(UnifiedEventType.CALL_ENDED, (event) => {
        addEvent(event);
        setCallState({
          legId: null,
          interactionId: null,
          state: null,
          destination: '',
        });
      });

      sdkRef.current.on(UnifiedEventType.CALL_HELD, (event) => {
        addEvent(event);
        setCallState((prev) => ({ ...prev, state: CallStateType.ON_HOLD }));
      });

      sdkRef.current.on(UnifiedEventType.CALL_RESUMED, (event) => {
        addEvent(event);
        setCallState((prev) => ({ ...prev, state: CallStateType.CONNECTED }));
      });

      sdkRef.current.on(UnifiedEventType.CALL_MUTED, addEvent);
      sdkRef.current.on(UnifiedEventType.CALL_UNMUTED, addEvent);
      sdkRef.current.on(UnifiedEventType.SDK_ERROR, addEvent);

      await sdkRef.current.initialize({
        vendor: VendorType.MPCC,
        orgId: config.realm,
        vendorConfig: {
          vendor: VendorType.MPCC,
          version: 'v1',
          serverUrl: config.serverUrl,
          user: config.user,
          password: config.password,
          realm: config.realm,
          mediaConfig: {
            audio: true,
            video: false,
          },
        },
        logger: {
          type: 'console',
        },
      });
    } catch (error) {
      console.error('Failed to connect:', error);
      alert(`Connection failed: ${error instanceof Error ? error.message : String(error)}`);
      setIsConnecting(false);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!sdkRef.current) return;

    try {
      await sdkRef.current.destroy();
      setIsConnected(false);
      setCallState({
        legId: null,
        interactionId: null,
        state: null,
        destination: '',
      });
      setEvents([]);
    } catch (error) {
      console.error('Failed to disconnect:', error);
    }
  };

  const handleCall = async () => {
    if (!sdkRef.current || !destination) return;

    try {
      await sdkRef.current.makeCall({
        destination,
        context: {
          cif: 'custom01',
          uid: 'daylacallid'
        },
      });
    } catch (error) {
      console.error('Failed to make call:', error);
      alert(`Call failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const handleHangup = async () => {
    if (!sdkRef.current || !callState.legId) return;

    try {
      await sdkRef.current.hangup({
        legId: callState.legId,
      });
    } catch (error) {
      console.error('Failed to hangup:', error);
    }
  };

  const handleMute = async () => {
    if (!sdkRef.current || !callState.legId) return;

    try {
      await sdkRef.current.mute({
        legId: callState.legId,
      });
    } catch (error) {
      console.error('Failed to mute:', error);
    }
  };

  const handleUnmute = async () => {
    if (!sdkRef.current || !callState.legId) return;

    try {
      await sdkRef.current.unmute({
        legId: callState.legId,
      });
    } catch (error) {
      console.error('Failed to unmute:', error);
    }
  };

  const handleHold = async () => {
    if (!sdkRef.current || !callState.legId) return;

    try {
      await sdkRef.current.hold({
        legId: callState.legId,
      });
    } catch (error) {
      console.error('Failed to hold:', error);
    }
  };

  const handleResume = async () => {
    if (!sdkRef.current || !callState.legId) return;

    try {
      await sdkRef.current.resume({
        legId: callState.legId,
      });
    } catch (error) {
      console.error('Failed to resume:', error);
    }
  };

  return (
    <div className="app">
      <header>
        <h1>UnifiedSDK React Demo</h1>
        <p>Click-to-Call with MPCC Adapter</p>
      </header>

      <div className="container">
        <div className="left-panel">
          <div className="config-section">
            <h2>Configuration</h2>
            <div className="form-group">
              <label>WebSocket URL</label>
              <input
                type="text"
                value={config.serverUrl}
                onChange={(e) => setConfig({ ...config, serverUrl: e.target.value })}
                placeholder="wss://your-server.com"
                disabled={isConnected}
              />
            </div>
            <div className="form-group">
              <label>User</label>
              <input
                type="text"
                value={config.user}
                onChange={(e) => setConfig({ ...config, user: e.target.value })}
                placeholder="1000"
                disabled={isConnected}
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={config.password}
                onChange={(e) => setConfig({ ...config, password: e.target.value })}
                placeholder="password"
                disabled={isConnected}
              />
            </div>
            <div className="form-group">
              <label>Realm</label>
              <input
                type="text"
                value={config.realm}
                onChange={(e) => setConfig({ ...config, realm: e.target.value })}
                placeholder="your-realm.com"
                disabled={isConnected}
              />
            </div>
            <button
              onClick={isConnected ? handleDisconnect : handleConnect}
              disabled={isConnecting}
              className={isConnected ? 'btn-disconnect' : 'btn-connect'}
            >
              {isConnecting ? 'Connecting...' : isConnected ? 'Disconnect' : 'Connect'}
            </button>
          </div>

          <div className="call-section">
            <h2>Call Controls</h2>
            <div className="form-group">
              <label>Destination</label>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Enter phone number"
                disabled={!isConnected || callState.state !== null}
              />
            </div>
            <button
              onClick={handleCall}
              disabled={!isConnected || !destination || callState.state !== null}
              className="btn-call"
            >
              📞 Call
            </button>

            {callState.state && (
              <div className="call-info">
                <p><strong>Status:</strong> {callState.state}</p>
                <p><strong>Destination:</strong> {callState.destination}</p>
                <p><strong>Leg ID:</strong> {callState.legId}</p>

                <div className="call-actions">
                  <button onClick={handleHangup} className="btn-hangup">
                    ❌ Hangup
                  </button>
                  <button onClick={handleMute} disabled={callState.state !== CallStateType.CONNECTED}>
                    🔇 Mute
                  </button>
                  <button onClick={handleUnmute} disabled={callState.state !== CallStateType.CONNECTED}>
                    🔊 Unmute
                  </button>
                  <button onClick={handleHold} disabled={callState.state !== CallStateType.CONNECTED}>
                    ⏸️ Hold
                  </button>
                  <button onClick={handleResume} disabled={callState.state !== CallStateType.ON_HOLD}>
                    ▶️ Resume
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="right-panel">
          <div className="events-section">
            <h2>Events Log</h2>
            <button onClick={() => setEvents([])} className="btn-clear">
              Clear
            </button>
            <div className="events-list">
              {events.length === 0 ? (
                <p className="no-events">No events yet</p>
              ) : (
                events.map((event) => (
                  <div key={event.id} className="event-item">
                    <div className="event-header">
                      <span className="event-type">{event.type}</span>
                      <span className="event-time">
                        {new Date(event.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <pre className="event-data">
                      {JSON.stringify(event.data, null, 2)}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
