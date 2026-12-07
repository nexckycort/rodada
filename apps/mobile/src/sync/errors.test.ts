import { describe, expect, test } from 'bun:test'
import { ApiDefect } from '@rodada/api-client'
import { InvalidRequest, RideNotFound, Unauthorized } from '@rodada/contracts'
import { HttpClientError, HttpClientRequest } from 'effect/http'
import { classifyError } from './errors'

const request = HttpClientRequest.get('http://10.0.2.2:4000/api/rides')

describe('classifyError', () => {
  test('treats a transport failure as offline', () => {
    const error = new HttpClientError.HttpClientError({
      reason: new HttpClientError.TransportError({
        request,
        cause: new TypeError('Network request failed'),
      }),
    })
    expect(classifyError(error)).toBe('offline')
  })

  test('treats a failed photo upload fetch as offline', () => {
    expect(
      classifyError(
        new ApiDefect({ cause: new TypeError('Network request failed') })
      )
    ).toBe('offline')
  })

  test('treats an unexpected status as a retryable failure', () => {
    expect(
      classifyError(new ApiDefect({ cause: { status: 502, body: '' } }))
    ).toBe('failed')
  })

  test('maps declared errors', () => {
    expect(classifyError(new Unauthorized())).toBe('unauthorized')
    expect(classifyError(new RideNotFound())).toBe('missing')
    expect(classifyError(new InvalidRequest({ message: 'bad' }))).toBe(
      'invalid'
    )
  })
})
