import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'

const { promptFileMock, showMessageMock } = vi.hoisted(() => ({
    promptFileMock: vi.fn(),
    showMessageMock: vi.fn(),
}))

// Mock utility functions
vi.mock('../src/utils', () => ({
    promptFile: promptFileMock,
    showMessage: showMessageMock,
}))

// Mock CircuitElement
vi.mock('../src/circuitElement', () => ({
    default: class CircuitElement {
        constructor(x, y, scope, direction, bitWidth) {
            this.x = x
            this.y = y
            this.scope = scope
            this.direction = direction
            this.bitWidth = bitWidth
        }
    },
}))

// Mock simulation area
vi.mock('../src/simulationArea', () => ({
    simulationArea: {},
}))

// Mock canvas API
vi.mock('../src/canvasApi', () => ({
    correctWidth: vi.fn(),
    rect: vi.fn(),
    fillText: vi.fn(),
    drawImage: vi.fn(),
}))

// Mock theme
vi.mock('../src/themer/themer', () => ({
    colors: {},
}))

import ImageAnnotation from '../src/modules/ImageAnnotation'

describe('ImageAnnotation image upload', () => {
    let annotation
    let ajaxMock
    let consoleErrorSpy

    beforeEach(() => {
        vi.clearAllMocks()

        annotation = new ImageAnnotation(100, 100, {}, 15, 20)
        annotation.loadImage = vi.fn()

        ajaxMock = vi.spyOn($, 'ajax')

        consoleErrorSpy = vi
            .spyOn(console, 'error')
            .mockImplementation(() => {})
    })

    afterEach(() => {
        ajaxMock.mockRestore()
        consoleErrorSpy.mockRestore()
    })

    it('uploads an image using the backend endpoint', async () => {
        const file = new File(['image-content'], 'test.png', {
            type: 'image/png',
        })

        promptFileMock.mockResolvedValue(file)
        ajaxMock.mockResolvedValue({
            url: 'http://localhost:3000/test-image.png',
        })

        await annotation.uploadImage()

        expect(promptFileMock).toHaveBeenCalledWith('image/*', false)

        expect(ajaxMock).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'POST',
                url: '/api/v1/images/upload',
                processData: false,
                contentType: false,
            }),
        )

        const formData = ajaxMock.mock.calls[0][0].data

        expect(formData).toBeInstanceOf(FormData)
        expect(formData.get('image')).toBe(file)
    })

    it('sets the returned image URL and loads the image', async () => {
        const file = new File(['image-content'], 'test.png', {
            type: 'image/png',
        })

        const imageUrl = 'http://localhost:3000/test-image.png'

        promptFileMock.mockResolvedValue(file)
        ajaxMock.mockResolvedValue({ url: imageUrl })

        await annotation.uploadImage()

        expect(annotation.imageUrl).toBe(imageUrl)
        expect(annotation.loadImage).toHaveBeenCalledOnce()
        expect(showMessageMock).toHaveBeenCalledWith('Image Uploaded')
    })

    it('does not upload when file selection is cancelled', async () => {
        promptFileMock.mockResolvedValue(undefined)

        await annotation.uploadImage()

        expect(ajaxMock).not.toHaveBeenCalled()
        expect(showMessageMock).not.toHaveBeenCalled()
    })

    it('handles an invalid upload response', async () => {
        const file = new File(['image-content'], 'test.png', {
            type: 'image/png',
        })

        promptFileMock.mockResolvedValue(file)
        ajaxMock.mockResolvedValue({})

        await annotation.uploadImage()

        expect(annotation.loadImage).not.toHaveBeenCalled()
        expect(showMessageMock).toHaveBeenCalledWith('Image Upload Failed')
        expect(consoleErrorSpy).toHaveBeenCalled()
    })

    it('handles backend upload failures', async () => {
        const file = new File(['image-content'], 'test.png', {
            type: 'image/png',
        })

        promptFileMock.mockResolvedValue(file)
        ajaxMock.mockRejectedValue(new Error('Upload failed'))

        await annotation.uploadImage()

        expect(annotation.loadImage).not.toHaveBeenCalled()
        expect(showMessageMock).toHaveBeenCalledWith('Image Upload Failed')
        expect(consoleErrorSpy).toHaveBeenCalled()
    })
})
