from futbol import profiles


def claim(value, rank="normal", **qualifiers):
    return {"rank": rank, "qualifiers": qualifiers,
            "mainsnak": {"snaktype": "value", "datavalue": {"value": value}}}  # fmt: skip


def birth(time, precision=11):
    return claim({"time": time, "precision": precision})


def height(amount, unit):
    return claim({"amount": amount, "unit": f"http://www.wikidata.org/entity/{unit}"})


def test_ficha_completa_y_altura_en_metros_o_centimetros():
    claims = {"P569": [birth("+2000-07-21T00:00:00Z")], "P2048": [height("+1.95", "Q11573")],
              "P27": [claim({"id": "Q20"})]}  # fmt: skip
    expected = {"birth": "2000-07-21", "height": 195, "country": "Q20"}
    assert profiles.profile({"claims": claims}) == expected
    claims["P2048"] = [height("+195", "Q174728")]
    assert profiles.profile({"claims": claims}) == expected


def test_lo_dudoso_queda_vacio():
    claims = {"P569": [birth("+2000-00-00T00:00:00Z", 9)], "P2048": [height("+6", "Q3710")],
              "P27": [claim({"id": "Q20"}), claim({"id": "Q145"})]}  # fmt: skip
    empty = {"birth": None, "height": None, "country": None}
    assert profiles.profile({"claims": claims}) == empty
    assert profiles.profile({}) == empty


def test_manda_el_preferido_y_no_cuenta_lo_que_termino():
    old, new = claim({"id": "Q1"}, P582=[{}]), claim({"id": "Q2"})
    assert profiles.best({"claims": {"P1532": [old, new]}}, "P1532") == {"id": "Q2"}
    chosen = claim({"id": "Q3"}, "preferred")
    assert profiles.best({"claims": {"P1532": [new, chosen]}}, "P1532") == {"id": "Q3"}
