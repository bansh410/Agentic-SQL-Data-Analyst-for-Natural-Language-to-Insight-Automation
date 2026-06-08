import qrcode
import os

url = "exp://192.168.31.199:8081"
img = qrcode.make(url)
output_path = r"C:\Users\bansh\.gemini\antigravity\brain\32823a51-43ff-417f-aaa4-fb64f0cb57cb\artifacts\expo_qr.png"

# Ensure directory exists
os.makedirs(os.path.dirname(output_path), exist_ok=True)

img.save(output_path)
print(f"QR Code saved to {output_path}")
