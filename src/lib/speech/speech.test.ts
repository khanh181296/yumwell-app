import { pickVoice } from './index'

const voice = (identifier: string, language: string, quality = 'Default') =>
  ({ identifier, language, name: identifier, quality }) as never

describe('pickVoice', () => {
  it('prefers a voice stored on the phone over a network one', () => {
    const voices = [
      voice('vi-vn-x-gft-network', 'vi-VN'),
      voice('vi-vn-x-gft-local', 'vi-VN'),
      voice('en-us-x-sfg-local', 'en-US'),
    ]
    expect(pickVoice(voices, 'vi-VN')).toEqual({ voice: 'vi-vn-x-gft-local', missing: false })
  })

  it('reads Android underscores and reports a missing language', () => {
    expect(pickVoice([voice('ko', 'ko_KR')], 'ko-KR')).toEqual({ voice: 'ko', missing: false })
    expect(pickVoice([voice('en', 'en-US')], 'vi-VN')).toEqual({ voice: undefined, missing: true })
  })

  it('lets the system choose while the engine lists no voices yet', () => {
    expect(pickVoice([], 'vi-VN')).toEqual({ voice: undefined, missing: false })
  })
})
