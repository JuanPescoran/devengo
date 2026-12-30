import functools
import http.server
import pathlib
import shutil
import sys
import tempfile
import threading

from playwright.sync_api import sync_playwright

compilado = pathlib.Path(__file__).resolve().parent.parent / 'dist'
if not (compilado / 'index.html').exists():
    sys.exit('No hay compilación. Corre primero: npm run compilar')


class Callado(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with tempfile.TemporaryDirectory() as raiz:
    shutil.copytree(compilado, pathlib.Path(raiz) / 'devengo')
    servidor = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Callado, directory=raiz))
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{servidor.server_port}/devengo/'
    avisos = []
    with sync_playwright() as p:
        navegador = p.chromium.launch()
        for ancho, alto in ((360, 640), (1280, 800)):
            pagina = navegador.new_page(viewport={'width': ancho, 'height': alto})
            pagina.on('console', lambda m: avisos.append(m.text))
            pagina.on('pageerror', lambda e: avisos.append(str(e)))
            pagina.on('request', lambda r: r.url.startswith((url, 'data:')) or avisos.append('salió a ' + r.url))
            pagina.goto(url)
            pagina.wait_for_selector('.cupon')
            sin_desborde = lambda: pagina.evaluate('document.documentElement.scrollWidth') <= ancho
            assert sin_desborde()
            assert 'Principal' in pagina.locator('.impreso').first.inner_text()
            assert pagina.locator('.resumen-flujo').is_visible() == (ancho >= 900)
            boton = pagina.get_by_role('button', name='Comparar con mi Excel').bounding_box()
            assert boton['y'] + boton['height'] <= alto, 'el botón principal no entra en la primera pantalla'

            precio = pagina.locator('.precio output')
            antes = precio.inner_text()
            pagina.get_by_role('slider').focus()
            pagina.keyboard.press('ArrowRight')
            assert precio.inner_text() != antes
            pagina.keyboard.press('ArrowLeft')

            pagina.locator('.cupon').nth(9).focus()
            pagina.keyboard.press('Enter')
            assert '1,024' in pagina.get_by_role('dialog').inner_text()
            pagina.keyboard.press('Escape')
            assert pagina.get_by_role('dialog').count() == 0

            pagina.get_by_role('button', name='Comparar con mi Excel').click()
            pagina.get_by_role('button', name='Buscar mi fila').click()
            assert 'No pegaste nada' in pagina.get_by_role('alert').inner_text()
            columna = pagina.get_by_label('Pega la columna')
            columna.fill('<img src=x onerror=alert(1)>')
            pagina.get_by_role('button', name='Buscar mi fila').click()
            assert pagina.locator('dialog img').count() == 0
            pagina.get_by_role('button', name='Poner un ejemplo con error').click()
            pagina.get_by_role('button', name='Buscar mi fila').click()
            assert 'entre 2' in pagina.locator('.veredicto').inner_text()

            pagina.get_by_role('button', name='Comparar con mi Excel').click()
            pagina.get_by_label('Pega la columna').fill('25\n25')
            pagina.get_by_role('button', name='Buscar mi fila').click()
            assert 'revisa' in pagina.locator('.veredicto h2').inner_text()

            pagina.get_by_label('Valor nominal').fill('')
            pagina.get_by_role('button', name='Calcular este bono').click()
            assert 'el valor nominal' in pagina.get_by_role('alert').inner_text()
            pagina.get_by_role('button', name='Vaciar').click()
            assert pagina.get_by_text('La mesa está vacía').is_visible()
            pagina.get_by_role('button', name='Volver al ejemplo').click()
            pagina.get_by_role('textbox', name='Años', exact=True).fill('100')
            pagina.get_by_label('Pagos por año').select_option('12')
            pagina.get_by_role('button', name='Calcular este bono').click()
            assert pagina.locator('.cupon').count() <= 48
            assert sin_desborde()
            pagina.close()
        navegador.close()
    servidor.shutdown()

assert not avisos, avisos
print('Recorrido en 360×640 y 1280×800: todo bien.')
