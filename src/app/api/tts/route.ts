import { NextRequest, NextResponse } from "next/server";
import {
  generateContentWithSmartAuth,
  getGeminiTtsModelName,
  isGeminiConfigured,
} from "@/lib/ai/client";
import { checkIpRateLimit, getClientIp } from "@/lib/rateLimit";

function pcm16ToWav(pcmData: Buffer, sampleRate = 24000): Buffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmData.length;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  pcmData.copy(buffer, 44);
  return buffer;
}

export async function POST(req: NextRequest) {
  try {
    const rate = checkIpRateLimit({
      ip: getClientIp(req),
      bucket: "tts",
      maxRequests: 40,
      windowMs: 60 * 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json({ fallback: true }, { status: 429 });
    }

    const body = await req.json();
    const text = String(body.text || "").trim().slice(0, 900);

    if (!text) {
      return NextResponse.json({ fallback: true }, { status: 400 });
    }

    const ttsEnabled = process.env.GEMINI_TTS_ENABLED !== "false";
    if (!isGeminiConfigured() || !ttsEnabled) {
      return NextResponse.json({ fallback: true });
    }

    const response = await generateContentWithSmartAuth({
      model: getGeminiTtsModelName(),
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Read the following workplace response clearly, warmly, and naturally in US English:\n\n${text}`,
            },
          ],
        },
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: "Kore",
            },
          },
        },
      },
    });

    const inlineData =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData;

    if (!inlineData?.data) {
      return NextResponse.json({ fallback: true });
    }

    const rawBuffer = Buffer.from(inlineData.data, "base64");
    const mime = (inlineData.mimeType || "").toLowerCase();

    if (mime.includes("wav") || mime.includes("mpeg") || mime.includes("mp3")) {
      return new NextResponse(new Uint8Array(rawBuffer), {
        status: 200,
        headers: {
          "Content-Type": inlineData.mimeType || "audio/wav",
          "Cache-Control": "private, max-age=3600",
        },
      });
    }

    // Gemini TTS devuelve PCM lineal 16-bit 24kHz; agregamos cabecera WAV estándar
    const wavBuffer = pcm16ToWav(rawBuffer, 24000);
    return new NextResponse(new Uint8Array(wavBuffer), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.warn("[/api/tts] Fallback a Web Speech API:", error);
    return NextResponse.json({ fallback: true });
  }
}
