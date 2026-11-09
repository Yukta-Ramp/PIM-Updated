function toggleEnvironmentalOther(executionContext) {
    var formContext = executionContext.getFormContext();

    var envAttr = formContext.getAttribute("zp_web_environmentalbreakdown");
    var otherCtrl = formContext.getControl("zp_web_environmentalbreakdownothers");

    if (!envAttr || !otherCtrl) return;

    var value = envAttr.getValue();

    var OTHERS_VALUE = 128700007;

    if (value === OTHERS_VALUE) {
        otherCtrl.setVisible(true);
    } else {
        otherCtrl.setVisible(false);
        formContext.getAttribute("zp_web_environmentalbreakdownothers").setValue(null);
    }
}
