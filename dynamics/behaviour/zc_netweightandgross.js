function validateVolumeWeight(executionContext) {

    var formContext = executionContext.getFormContext();
    var eventArgs = executionContext.getEventArgs();

    var volumeAttr = formContext.getAttribute("zc_VolumeBaseUM");
    var netAttr = formContext.getAttribute("zp_attribute_netmass");
    var grossAttr = formContext.getAttribute("zp_attribute_grossweight");

    if (!volumeAttr) return;

    var volume = volumeAttr.getValue();
    var netWeight = netAttr ? netAttr.getValue() : null;
    var grossWeight = grossAttr ? grossAttr.getValue() : null;

    if (volume != null) {

        // Validate Net Weight
        if (netWeight != null && netWeight > volume * 100) {
            eventArgs.preventDefault();
            formContext.ui.setFormNotification(
                "Net Weight seems inconsistent with Volume. Please check decimal separator.",
                "ERROR",
                "netWeightError"
            );
            return;
        }

        // Validate Gross Weight
        if (grossWeight != null && grossWeight > volume * 100) {
            eventArgs.preventDefault();
            formContext.ui.setFormNotification(
                "Gross Weight seems inconsistent with Volume. Please check decimal separator.",
                "ERROR",
                "grossWeightError"
            );
            return;
        }

        formContext.ui.clearFormNotification("netWeightError");
        formContext.ui.clearFormNotification("grossWeightError");
    }
}