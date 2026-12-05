import modelkit as mk
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'shared'))
from cabin_builder import build_cabin
build_cabin('diogu')
