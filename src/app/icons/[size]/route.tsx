import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ size: string }> }
) {
  const { size: rawSize } = await context.params;
  const dimension = rawSize === "512" ? 512 : 192;
  const fontSize = dimension === 512 ? 230 : 88;
  const radius = Math.round(dimension * 0.24);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #4f46e5 0%, #1e1b4b 100%)",
          borderRadius: `${radius}px`,
          color: "#ffffff",
          fontSize,
          fontWeight: 900,
          letterSpacing: "-4px",
        }}
      >
        RS
      </div>
    ),
    {
      width: dimension,
      height: dimension,
    }
  );
}
