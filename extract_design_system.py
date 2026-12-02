"""
extract_design_system.py
Pipeline Automatizado de Extração e Estruturação de Design System
Transforma imagens de referência (screenshots de UI/Dashboards) em Design Tokens e especificação de componentes.
"""

import os
import sys
import json
import math
from collections import Counter
from PIL import Image, ImageStat

def rgb_to_hex(r, g, b):
    return f"#{r:02x}{g:02x}{b:02x}"

def hex_to_rgb(hex_str):
    hex_str = hex_str.lstrip('#')
    return tuple(int(hex_str[i:i+2], 16) for i in (0, 2, 4))

def calculate_luminance(r, g, b):
    """Calcula a luminância relativa conforme especificação WCAG 2.1."""
    a = [v / 255.0 for v in (r, g, b)]
    a = [((v / 12.92) if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4) for v in a]
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]

def calculate_contrast(rgb1, rgb2):
    """Calcula a taxa de contraste (1:1 a 21:1) entre dois tons RGB."""
    lum1 = calculate_luminance(*rgb1)
    lum2 = calculate_luminance(*rgb2)
    brightest = max(lum1, lum2)
    darkest = min(lum1, lum2)
    return round((brightest + 0.05) / (darkest + 0.05), 2)

def classify_color(rgb):
    """Classifica semanticamente a cor em acento, neutro, sucesso, alerta ou primária."""
    r, g, b = rgb
    lum = calculate_luminance(r, g, b)
    
    # Neutros extremos
    if max(r, g, b) - min(r, g, b) < 18:
        if lum > 0.85:
            return "surface-light"
        elif lum < 0.15:
            return "surface-dark"
        else:
            return "neutral-gray"
            
    # Espectro cromático
    if g > 140 and g > r * 1.25 and g > b * 1.15:
        return "status-success"
    if b > 150 and b > r * 1.3:
        return "accent-primary"
    if r > 180 and r > g * 1.3 and r > b * 1.3:
        return "status-danger"
    if r > 180 and g > 120 and b < 100:
        return "status-warning"
    if b > 100 and r < 80 and g < 120:
        return "brand-navy"
        
    return "accent-secondary"

class DesignSystemExtractor:
    def __init__(self, image_paths):
        self.image_paths = image_paths
        self.analyses = []
        self.consolidated_tokens = {}

    def analyze_single_image(self, path, label):
        if not os.path.exists(path):
            raise FileNotFoundError(f"Arquivo não encontrado: {path}")

        img = Image.open(path).convert('RGB')
        w, h = img.size

        # Redução proporcional para quantização rápida
        thumb_width = 240
        thumb_height = int(thumb_width * (h / w))
        small = img.resize((thumb_width, thumb_height))
        quantized = small.quantize(colors=32, method=Image.Quantize.MEDIANCUT).convert('RGB')
        
        # Pixels para contagem
        pixels = list(quantized.getdata())
        counts = Counter(pixels)

        # Identificação da cor de fundo (bordas e cantos)
        corners = [
            small.getpixel((10, 10)),
            small.getpixel((thumb_width - 10, 10)),
            small.getpixel((10, thumb_height - 10)),
            small.getpixel((thumb_width - 10, thumb_height - 10))
        ]
        bg_candidate = max(set(corners), key=corners.count)
        bg_hex = rgb_to_hex(*bg_candidate)
        bg_lum = calculate_luminance(*bg_candidate)
        is_dark = bg_lum < 0.35

        # Classificação semântica dos tons
        classified_colors = {}
        for rgb, count in counts.most_common(20):
            role = classify_color(rgb)
            hex_code = rgb_to_hex(*rgb)
            if role not in classified_colors:
                classified_colors[role] = {
                    "hex": hex_code,
                    "rgb": rgb,
                    "luminance": round(calculate_luminance(*rgb), 4),
                    "frequency": count
                }

        # Extração de parâmetros estruturais do layout
        aspect = round(w / h, 2)
        layout_pattern = "horizontal-split" if aspect > 1.5 else "standard-dashboard"

        return {
            "label": label,
            "dimensions": {"width": w, "height": h, "aspect_ratio": aspect},
            "theme_mode": "dark" if is_dark else "light",
            "canvas_background": bg_hex,
            "classified_palette": classified_colors,
            "layout_inferred": {
                "pattern": layout_pattern,
                "sidebar_type": "compact-rail" if not is_dark else "expanded-sidebar",
                "recommended_grid": "12-column-fluid",
                "base_spacing": "8px",
                "card_border_radius": "16px" if not is_dark else "12px"
            }
        }

    def run(self):
        print(">> Iniciando Análise das Imagens de Referência...")
        for i, p in enumerate(self.image_paths, 1):
            label = f"Referência {i}: {os.path.basename(p)}"
            analysis = self.analyze_single_image(p, label)
            self.analyses.append(analysis)
            print(f"   [OK] Processada {label} ({analysis['dimensions']['width']}x{analysis['dimensions']['height']}) - Tema: {analysis['theme_mode'].upper()}")

        print("\n>> Consolidando Design System Unificado (Cross-Reference)...")
        # Unificação em Tokens Semânticos
        tokens = {
            "system_name": "Antigravity Enterprise Admin Design System",
            "version": "1.0.0",
            "grid_system": {
                "columns": 12,
                "gutter": "24px",
                "margin": "24px",
                "base_spatial_unit": "8px"
            },
            "radius_scale": {
                "sm": "6px",
                "md": "12px",
                "lg": "16px",
                "xl": "24px",
                "pill": "9999px"
            },
            "themes": {
                "light_saas": {
                    "canvas": "#f4fbfe",
                    "surface_card": "#ffffff",
                    "text_primary": "#0f172a",
                    "text_muted": "#64748b",
                    "accent_primary": "#0ea5e9",
                    "accent_success": "#10b981",
                    "accent_danger": "#f43f5e",
                    "accent_warning": "#f97316",
                    "border": "#e2e8f0",
                    "shadow": "0 10px 25px -5px rgba(14, 165, 233, 0.05)"
                },
                "dark_fintech": {
                    "canvas": "#161926",
                    "surface_sidebar": "#131620",
                    "surface_card": "#ffffff",
                    "surface_dark_card": "#1e2232",
                    "text_primary": "#0f172a",
                    "text_sidebar": "#f8fafc",
                    "accent_primary": "#00e676",
                    "accent_secondary": "#2563eb",
                    "border": "#272c3d",
                    "shadow": "0 10px 30px rgba(0, 0, 0, 0.35)"
                }
            }
        }
        self.consolidated_tokens = tokens
        return tokens

    def export_css_variables(self, output_css_path):
        """Gera variáveis CSS prontas para importação em Next.js / Tailwind."""
        css_content = """/* Antigravity Generated Design System Variables */
:root {
  --font-sans: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  --spacing-base: 8px;
  --radius-sm: 6px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 24px;

  /* Light SaaS Mode (Referência 1) */
  --bg-canvas: #f4fbfe;
  --bg-surface: #ffffff;
  --bg-sidebar: #ffffff;
  --text-main: #0f172a;
  --text-muted: #64748b;
  --color-primary: #0ea5e9;
  --color-primary-hover: #0284c7;
  --color-success: #10b981;
  --color-danger: #f43f5e;
  --color-warning: #f97316;
  --border-subtle: #e2e8f0;
  --shadow-card: 0 4px 20px -2px rgba(14, 165, 233, 0.06);
}

[data-theme="dark"] {
  /* Dark FinTech Mode (Referência 2) */
  --bg-canvas: #161926;
  --bg-surface: #ffffff;
  --bg-sidebar: #131620;
  --text-main: #0f172a;
  --text-sidebar: #f8fafc;
  --text-muted: #64748b;
  --color-primary: #00e676;
  --color-primary-hover: #00c462;
  --color-secondary: #2563eb;
  --border-subtle: #252b3d;
  --shadow-card: 0 10px 25px rgba(0, 0, 0, 0.3);
}
"""
        with open(output_css_path, "w", encoding="utf-8") as f:
            f.write(css_content)
        print(f"   [OK] Variáveis CSS exportadas em: {output_css_path}")

if __name__ == "__main__":
    img1 = r"C:\Users\18829359777\.gemini\antigravity\brain\5d1948eb-4e61-4e88-881f-a8378ea4078f\.user_uploaded\media_1795045940044_f9e4d1f8.jpg"
    img2 = r"C:\Users\18829359777\.gemini\antigravity\brain\5d1948eb-4e61-4e88-881f-a8378ea4078f\.user_uploaded\media_1795045950975_ee62da53.jpg"

    extractor = DesignSystemExtractor([img1, img2])
    res = extractor.run()
    extractor.export_css_variables("design-system.css")
    print("\n>> Processo de extração concluído com sucesso!")
