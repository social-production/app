// Push on the phone apps (ADR 0150): see `#lib/holo/phonePush.ts`; calls that reach a closed one
// (ADR 0181): `#lib/holo/phoneCalls.ts`.
export {
  askPhoneNotifications,
  onPhoneCall,
  onPhoneLink,
  phoneCall,
  phoneCallGone,
  phonePush,
  phoneRingOver,
  registerPhone,
  rejoinRelays,
  takePhoneLink,
  usePhonePush,
  type PhonePush,
} from '#lib/holo/index.ts';
