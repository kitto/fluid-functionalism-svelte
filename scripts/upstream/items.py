"""Prints the names of the items in registry.json, in order: the argument list for registry.py."""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
print(' '.join(item['name'] for item in json.load(open(os.path.join(ROOT, 'registry.json')))['items']))
