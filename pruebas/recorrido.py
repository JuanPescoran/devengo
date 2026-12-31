"""Recorre la versión compilada como una persona: empuja, baja, comprueba y lee el reclamo.

Uso: npm run compilar && python pruebas/recorrido.py [carpeta para las capturas]
"""

import functools
import http.server
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
TAMANOS = {"celular": (360, 640), "computadora": (1280, 800)}
ANCHOS = (900, 1024, 1200, 1280, 1440, 1920)
CHOQUE = """() => {
  const texto = Math.max(...[...document.querySelectorAll(".cabeza h1, .cabeza p, .pasos article *")]
    .flatMap((e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()].map((c) => c.right) }));
  return texto - document.querySelector(".hueco").getBoundingClientRect().left;
}"""


class Callado(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def servir() -> str:
    servidor = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Callado, directory=RAIZ / "dist"))
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{servidor.server_port}/index.html"


def recorrer(pagina, foto) -> None:
    titulo = pagina.locator("article[data-paso='0'] h2")
    assert titulo.inner_text() == "Empuja una ficha"
    foto("1-portada")
    lienzo = pagina.locator(".recorrido canvas").bounding_box()
    angosto = pagina.viewport_size["width"] < 900
    pagina.mouse.click(lienzo["x"] + lienzo["width"] * (0.5 if angosto else 0.62), lienzo["y"] + lienzo["height"] * (0.65 if angosto else 0.5))
    pagina.wait_for_function("document.querySelector(\"article[data-paso='0'] h2\").textContent.includes('tumbas')")
    pagina.wait_for_timeout(600)
    foto("2-empujada")
    caidas = titulo.inner_text()
    pagina.get_by_role("button", name="Tumbar una más").click()
    assert titulo.inner_text() != caidas

    pagina.get_by_role("link", name="Comprobar mi pago").click()
    pagina.get_by_role("button", name="Comprobar mi pago").click()
    assert "Todavía no puedo comprobarlo" in pagina.inner_text(".salida")
    pagina.get_by_role("button", name="Llenar con un ejemplo").click()
    pagina.get_by_role("button", name="Comprobar mi pago").click()
    pagina.locator(".hoja .mal").wait_for()
    pagina.wait_for_timeout(900)
    foto("3-resultado")
    salida = pagina.inner_text(".salida")
    assert "No cuadra" in salida and "artículo 29" in salida
    pagina.fill("#nuevo", "")
    pagina.get_by_role("button", name="Comprobar mi pago").click()
    assert "Deben quedarte 20 cuotas" in pagina.inner_text(".salida")
    ancho = pagina.evaluate("[document.documentElement.scrollWidth, innerWidth]")
    assert ancho[0] <= ancho[1], f"La página se sale de lado: {ancho}"


def principal() -> None:
    capturas = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    direccion = servir()
    with sync_playwright() as p:
        navegador = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        for nombre, (ancho, alto) in TAMANOS.items():
            pagina = navegador.new_page(viewport={"width": ancho, "height": alto}, reduced_motion="reduce")
            errores: list[str] = []
            pagina.on("pageerror", lambda e: errores.append(str(e)))
            pagina.on("console", lambda m: errores.append(m.text) if m.type == "error" else None)
            pagina.on("request", lambda r: errores.append(r.url) if not r.url.startswith((direccion.rsplit("/", 1)[0], "data:", "blob:")) else None)
            pagina.goto(direccion)
            pagina.locator(".invita").wait_for()

            def foto(cual: str) -> None:
                if capturas:
                    capturas.mkdir(parents=True, exist_ok=True)
                    pagina.screenshot(path=capturas / f"{nombre}-{cual}.png")

            recorrer(pagina, foto)
            assert not errores, errores
            print(f"{nombre}: bien")
            pagina.close()
        for ancho in ANCHOS:
            pagina = navegador.new_page(viewport={"width": ancho, "height": 768}, reduced_motion="reduce")
            pagina.goto(direccion)
            pagina.locator(".invita").wait_for()
            choque = pagina.evaluate(CHOQUE)
            assert choque <= 0, f"A {ancho} de ancho, las fichas entran {choque:.0f} px en el texto"
            pagina.close()
        print("texto y fichas no se tocan: bien")
        navegador.close()


if __name__ == "__main__":
    principal()
