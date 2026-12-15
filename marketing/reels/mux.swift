// Puts an audio track (AAC .m4a) onto a silent video without re-encoding either, with macOS's AVFoundation.
//   afconvert -f m4af -d aac -b 192000 mix.wav mix.m4a
//   swift marketing/reels/mux.swift <video.mp4> <audio.m4a> <out.mp4>
import AVFoundation
import Foundation

let args = CommandLine.arguments
guard args.count == 4 else {
    print("usage: swift mux.swift <video.mp4> <audio.m4a> <out.mp4>")
    exit(1)
}
let video = AVURLAsset(url: URL(fileURLWithPath: args[1]))
let audio = AVURLAsset(url: URL(fileURLWithPath: args[2]))
let outURL = URL(fileURLWithPath: args[3])

let done = DispatchSemaphore(value: 0)
var failed = false
Task {
    do {
        let composition = AVMutableComposition()
        let duration = try await video.load(.duration)
        let range = CMTimeRange(start: .zero, duration: duration)
        guard let v = try await video.loadTracks(withMediaType: .video).first,
              let a = try await audio.loadTracks(withMediaType: .audio).first else { throw NSError(domain: "mux", code: 1) }
        let vTrack = composition.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)!
        try vTrack.insertTimeRange(range, of: v, at: .zero)
        let aDuration = try await audio.load(.duration)
        let aTrack = composition.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)!
        try aTrack.insertTimeRange(CMTimeRange(start: .zero, duration: CMTimeMinimum(duration, aDuration)), of: a, at: .zero)

        try? FileManager.default.removeItem(at: outURL)
        guard let export = AVAssetExportSession(asset: composition, presetName: AVAssetExportPresetPassthrough) else { throw NSError(domain: "mux", code: 2) }
        export.outputURL = outURL
        export.outputFileType = .mp4
        export.shouldOptimizeForNetworkUse = true
        await export.export()
        if export.status != .completed { throw export.error ?? NSError(domain: "mux", code: 3) }
        print("wrote \(outURL.path)")
    } catch {
        print("failed: \(error)")
        failed = true
    }
    done.signal()
}
done.wait()
exit(failed ? 1 : 0)
